
import csv
import json
import os
import sys

from datetime import datetime, timezone
from pathlib import Path

from supabase import create_client


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent
STAGING_DIR = BASE_DIR / "baseline_staging"

ARTIST_METRICS = [
    "followers",
    "total_plays",
    "monthly_listeners",
]

TRACK_METRICS = [
    "plays",
    "likes",
    "reposts",
    "playlist_adds",
    "engagement_rate",
]


# ============================================================
# GENERAL HELPERS
# ============================================================

def utc_now():
    return datetime.now(timezone.utc)


def iso_timestamp(value):
    if not value:
        return utc_now().isoformat()

    try:
        parsed = datetime.fromisoformat(
            str(value).replace("Z", "+00:00")
        )

        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)

        return parsed.isoformat()

    except (TypeError, ValueError):
        return utc_now().isoformat()


def missing(value):
    return value is None or str(value).strip().lower() in {
        "",
        "n/a",
        "na",
        "none",
        "null",
        "unknown",
    }


def number_or_none(value):
    if missing(value):
        return None

    try:
        return float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return None


def integer_or_none(value):
    number = number_or_none(value)

    if number is None:
        return None

    return int(number)


def clean_url(value):
    if missing(value):
        return None

    return str(value).strip().rstrip("/")


def read_csv(filepath):
    with open(filepath, "r", newline="", encoding="utf-8-sig") as file:
        return list(csv.DictReader(file))


def read_json(filepath):
    with open(filepath, "r", encoding="utf-8") as file:
        return json.load(file)


def find_run_directory():
    if len(sys.argv) > 1:
        directory = Path(sys.argv[1])

        if not directory.is_absolute():
            directory = BASE_DIR / directory

        if not (directory / "baseline_status.json").exists():
            raise FileNotFoundError(
                f"No baseline_status.json found in {directory}"
            )

        return directory

    if not STAGING_DIR.exists():
        raise FileNotFoundError(
            f"Staging directory does not exist: {STAGING_DIR}"
        )

    candidates = [
        directory
        for directory in STAGING_DIR.iterdir()
        if directory.is_dir()
        and (directory / "baseline_status.json").exists()
    ]

    if not candidates:
        raise FileNotFoundError(
            "No completed scraper runs were found in baseline_staging."
        )

    return max(candidates, key=lambda path: path.stat().st_mtime)


def get_supabase_client():
    url = os.environ.get("SUPABASE_URL")
    secret = os.environ.get("SUPABASE_SECRET_KEY")

    if not url or not secret:
        raise RuntimeError(
            "Missing SUPABASE_URL or SUPABASE_SECRET_KEY environment variable."
        )

    return create_client(url, secret)


def get_existing_record(client, table, column, value):
    response = (
        client.table(table)
        .select("*")
        .eq(column, value)
        .limit(1)
        .execute()
    )

    return response.data[0] if response.data else None


def save_current_record(client, table, payload, unique_column, unique_value):
    """
    Insert a new record or update an existing record.

    Existing first_seen_at and fields omitted from the payload
    are preserved.
    """

    existing = get_existing_record(
        client,
        table,
        unique_column,
        unique_value,
    )

    if existing:
        payload["first_seen_at"] = existing.get("first_seen_at")

        response = (
            client.table(table)
            .update(payload)
            .eq("id", existing["id"])
            .execute()
        )

        return response.data[0] if response.data else {
            **existing,
            **payload,
        }

    response = client.table(table).insert(payload).execute()

    if not response.data:
        raise RuntimeError(
            f"Supabase did not return the inserted {table} record."
        )

    return response.data[0]


def save_daily_snapshot(
    client,
    table,
    entity_column,
    entity_id,
    snapshot_date,
    payload,
    metric_fields,
):
    """
    Upsert one snapshot per entity per day.

    If a same-day rerun has missing metrics, retain the
    previously saved values rather than replacing them with NULL.
    """

    existing_response = (
        client.table(table)
        .select("*")
        .eq(entity_column, entity_id)
        .eq("snapshot_date", snapshot_date)
        .limit(1)
        .execute()
    )

    existing = (
        existing_response.data[0]
        if existing_response.data
        else None
    )

    if existing:
        for field in metric_fields:
            if payload.get(field) is None:
                payload[field] = existing.get(field)

        payload["recorded_at"] = existing.get(
            "recorded_at"
        ) or payload["recorded_at"]

    client.table(table).upsert(
        payload,
        on_conflict=f"{entity_column},snapshot_date",
    ).execute()


# ============================================================
# MANIFEST HELPERS
# ============================================================

def catalog_status_by_url(manifest):
    result = {}

    for artist in manifest.get("artists", []):
        url = clean_url(artist.get("url"))

        if url:
            result[url] = {
                "success": artist.get("success", False),
                "catalog_complete": artist.get(
                    "catalog_complete",
                    False,
                ),
                "tracks_discovered": artist.get(
                    "tracks_discovered",
                    0,
                ),
            }

    return result


def build_run_error_message(manifest):
    details = {
        "failed_artists": [
            {
                "url": artist.get("url"),
                "error": artist.get("error"),
            }
            for artist in manifest.get("artists", [])
            if not artist.get("success")
        ],
        "incomplete_catalog_urls": manifest.get(
            "incomplete_catalog_urls",
            [],
        ),
        "track_failures": manifest.get(
            "track_failures",
            [],
        ),
    }

    if not any(details.values()):
        return None

    message = json.dumps(details, ensure_ascii=False)

    return message[:5000]


# ============================================================
# ARTIST UPLOAD
# ============================================================

def upload_artists(
    client,
    artist_rows,
    catalog_status,
    observed_at,
    snapshot_date,
):
    artists_by_name = {}
    uploaded_count = 0

    for row in artist_rows:
        artist_url = clean_url(row.get("url"))
        artist_name = row.get("artist_name", "").strip()

        if not artist_url or not artist_name:
            print("Skipping artist with missing URL or name.")
            continue

        catalog = catalog_status.get(artist_url, {})
        catalog_complete = catalog.get(
            "catalog_complete",
            False,
        )

        payload = {
            "audiomack_url": artist_url,
            "artist_name": artist_name,
            "last_seen_at": observed_at,
            "last_scraped_at": observed_at,
            "updated_at": utc_now().isoformat(),
        }

        profile_image = row.get("profile_image")

        if not missing(profile_image):
            payload["profile_image"] = profile_image

        for field in ARTIST_METRICS:
            value = number_or_none(row.get(field))

            if value is not None:
                payload[field] = value

        member_since = row.get("member_since")

        if not missing(member_since):
            payload["member_since"] = member_since

        # A partial catalog must not overwrite the known
        # complete catalog track count.
        if catalog_complete:
            tracks_found = integer_or_none(
                row.get("tracks_found")
            )

            if tracks_found is not None:
                payload["tracks_found"] = tracks_found

        existing = get_existing_record(
            client,
            "artists",
            "audiomack_url",
            artist_url,
        )

        if existing:
            payload["first_seen_at"] = existing.get(
                "first_seen_at"
            )
            response = (
                client.table("artists")
                .update(payload)
                .eq("id", existing["id"])
                .execute()
            )
            artist_record = (
                response.data[0]
                if response.data
                else {**existing, **payload}
            )
        else:
            payload["first_seen_at"] = observed_at

            response = (
                client.table("artists")
                .insert(payload)
                .execute()
            )

            if not response.data:
                raise RuntimeError(
                    f"Could not insert artist: {artist_name}"
                )

            artist_record = response.data[0]

        artist_id = artist_record["id"]

        snapshot_payload = {
            "artist_id": artist_id,
            "snapshot_date": snapshot_date,
            "followers": number_or_none(row.get("followers")),
            "total_plays": number_or_none(row.get("total_plays")),
            "monthly_listeners": number_or_none(
                row.get("monthly_listeners")
            ),
            "tracks_found": (
                integer_or_none(row.get("tracks_found"))
                if catalog_complete
                else None
            ),
            "recorded_at": observed_at,
        }

        save_daily_snapshot(
            client,
            "artist_daily_metrics",
            "artist_id",
            artist_id,
            snapshot_date,
            snapshot_payload,
            [
                "followers",
                "total_plays",
                "monthly_listeners",
                "tracks_found",
            ],
        )

        # Track CSVs contain artist_name rather than artist URL.
        artists_by_name.setdefault(
            artist_name.casefold(),
            [],
        ).append({
            "id": artist_id,
            "url": artist_url,
            "artist_name": artist_name,
        })

        uploaded_count += 1
        print(f"  Artist saved: {artist_name}")

    return artists_by_name, uploaded_count


# ============================================================
# TRACK UPLOAD
# ============================================================

def upload_tracks(
    client,
    track_rows,
    artists_by_name,
    observed_at,
    snapshot_date,
):
    uploaded_count = 0

    for row in track_rows:
        track_url = clean_url(row.get("track_url"))
        track_title = row.get("track_title", "").strip()
        artist_name = row.get("artist_name", "").strip()

        if not track_url or not track_title or not artist_name:
            print("Skipping track with missing identity fields.")
            continue

        matching_artists = artists_by_name.get(
            artist_name.casefold(),
            [],
        )

        if len(matching_artists) != 1:
            print(
                f"  Skipping track with ambiguous or missing artist: "
                f"{track_title} ({artist_name})"
            )
            continue

        artist = matching_artists[0]

        payload = {
            "artist_id": artist["id"],
            "artist_name": artist_name,
            "track_url": track_url,
            "track_title": track_title,
            "last_seen_at": observed_at,
            "last_scraped_at": observed_at,
        }

        album_art = row.get("album_art")

        if not missing(album_art):
            payload["album_art"] = album_art

        for field in [
            "plays",
            "likes",
            "reposts",
            "playlist_adds",
        ]:
            value = number_or_none(row.get(field))

            if value is not None:
                payload[field] = value

        release_date = row.get("release_date")

        if not missing(release_date):
            payload["release_date"] = release_date

        existing = get_existing_record(
            client,
            "tracks",
            "track_url",
            track_url,
        )

        if existing:
            payload["first_seen_at"] = existing.get(
                "first_seen_at"
            )

            response = (
                client.table("tracks")
                .update(payload)
                .eq("id", existing["id"])
                .execute()
            )

            track_record = (
                response.data[0]
                if response.data
                else {**existing, **payload}
            )

        else:
            payload["first_seen_at"] = observed_at

            response = (
                client.table("tracks")
                .insert(payload)
                .execute()
            )

            if not response.data:
                raise RuntimeError(
                    f"Could not insert track: {track_title}"
                )

            track_record = response.data[0]

        track_id = track_record["id"]

        snapshot_payload = {
            "track_id": track_id,
            "snapshot_date": snapshot_date,
            "plays": number_or_none(row.get("plays")),
            "likes": number_or_none(row.get("likes")),
            "reposts": number_or_none(row.get("reposts")),
            "playlist_adds": number_or_none(
                row.get("playlist_adds")
            ),
            # The scraper does not currently calculate this field.
            "engagement_rate": None,
            "recorded_at": observed_at,
        }

        save_daily_snapshot(
            client,
            "track_daily_metrics",
            "track_id",
            track_id,
            snapshot_date,
            snapshot_payload,
            TRACK_METRICS,
        )

        uploaded_count += 1

        print(
            f"  Track saved: {artist_name} - {track_title}"
        )

    return uploaded_count


# ============================================================
# SCRAPE RUN RECORD
# ============================================================

def save_scrape_run(
    client,
    manifest,
    artists_uploaded,
    tracks_uploaded,
):
    status = manifest.get("status", "failed")

    if status not in {"succeeded", "partial", "failed"}:
        status = "failed"

    payload = {
        "started_at": iso_timestamp(
            manifest.get("started_at_utc")
        ),
        "completed_at": iso_timestamp(
            manifest.get("finished_at_utc")
        ),
        "status": status,
        "artists_scraped": artists_uploaded,
        "tracks_scraped": tracks_uploaded,
        "error_message": build_run_error_message(manifest),
    }

    client.table("scrape_runs").insert(payload).execute()

    print(f"Scrape run recorded: {status.upper()}")


# ============================================================
# MAIN
# ============================================================

def main():
    run_directory = find_run_directory()

    print("=" * 65)
    print("LIBERIAN PULSE - SUPABASE UPLOADER")
    print("=" * 65)
    print(f"Run directory: {run_directory}")

    manifest_path = run_directory / "baseline_status.json"
    manifest = read_json(manifest_path)

    artist_filename = manifest.get(
        "output_files", {}
    ).get("artists_csv")

    track_filename = manifest.get(
        "output_files", {}
    ).get("tracks_csv")

    if not artist_filename or not track_filename:
        raise RuntimeError(
            "The run manifest does not identify both CSV files."
        )

    artist_path = run_directory / artist_filename
    track_path = run_directory / track_filename

    if not artist_path.exists() or not track_path.exists():
        raise FileNotFoundError(
            "The artist or track CSV referenced by the manifest is missing."
        )

    artist_rows = read_csv(artist_path)
    track_rows = read_csv(track_path)

    snapshot_date = manifest.get(
        "snapshot_date",
        utc_now().strftime("%Y-%m-%d"),
    )

    observed_at = iso_timestamp(
        manifest.get("finished_at_utc")
    )

    print(f"Snapshot date: {snapshot_date}")
    print(f"Artist rows: {len(artist_rows)}")
    print(f"Track rows: {len(track_rows)}")
    print(f"Scraper status: {manifest.get('status', 'unknown')}")

    client = get_supabase_client()

    print("\nUploading successful artist observations...")

    artists_by_name, artists_uploaded = upload_artists(
        client,
        artist_rows,
        catalog_status_by_url(manifest),
        observed_at,
        snapshot_date,
    )

    print("\nUploading successful track observations...")

    tracks_uploaded = upload_tracks(
        client,
        track_rows,
        artists_by_name,
        observed_at,
        snapshot_date,
    )

    save_scrape_run(
        client,
        manifest,
        artists_uploaded,
        tracks_uploaded,
    )

    print("\n" + "=" * 65)
    print("SUPABASE UPLOAD COMPLETED")
    print("=" * 65)
    print(f"Artists uploaded: {artists_uploaded}")
    print(f"Tracks uploaded: {tracks_uploaded}")
    print(f"Snapshot date: {snapshot_date}")
    print("=" * 65)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"\nSUPABASE UPLOAD FAILED: {error}")
        raise SystemExit(1)
