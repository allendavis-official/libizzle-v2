"""
Audiomack Artist & Track Data Scraper
V7 - L-I-BIZZLE VALIDATED BASELINE EDITION

- Preserves the existing 30-artist list and CSV schemas.
- Retries temporary page-navigation failures.
- Rejects invalid artist and track pages.
- Tracks whether full catalog pagination completed.
- Saves all output in a separate staging folder.
- Writes baseline_status.json with the run result.
- Does not treat missing individual metrics as scrape failures.
"""

import csv
import json
import re
import time

from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright


# ============================================================
# CONFIGURATION
# ============================================================

ARTISTS = [
    "https://audiomack.com/vibeking-sio",
    "https://audiomack.com/nahj",
    "https://audiomack.com/spizeofficial",
    "https://audiomack.com/will-flash",
    "https://audiomack.com/stunn",
    "https://audiomack.com/elvissaywon226",
    "https://audiomack.com/fluxiimusic",
    "https://audiomack.com/teddyride",
    "https://audiomack.com/Jaredo",
    "https://audiomack.com/troublecoming",
    "https://audiomack.com/cralorboi_cic",
    "https://audiomack.com/mccaro",
    "https://audiomack.com/jboydeprophet-1",
    "https://audiomack.com/christoph-the-change",
    "https://audiomack.com/brickson_",
    "https://audiomack.com/barsee-mocopala-kiloda",
    "https://audiomack.com/mr-church1",
    "https://audiomack.com/natif",
    "https://audiomack.com/LilMore",
    "https://audiomack.com/writerman_willy",
    "https://audiomack.com/kpanto_",
    "https://audiomack.com/boifattyofficial",
    "https://audiomack.com/buckyraw",
    "https://audiomack.com/kobazziee",
    "https://audiomack.com/jslughtofficial",
    "https://audiomack.com/j-rap-",
    "https://audiomack.com/nuchie-meek-",
    "https://audiomack.com/KELLz",
    "https://audiomack.com/Fazari",
]

MAX_TRACKS_PER_ARTIST = 0  # 0 means all tracks
SCRAPE_FULL_CATALOG = True

MAX_NAVIGATION_ATTEMPTS = 3
MAX_LOAD_MORE_CLICKS = 10
PAGE_TIMEOUT = 60000

ARTIST_FIELDS = [
    "timestamp",
    "artist_name",
    "url",
    "profile_image",
    "followers",
    "total_plays",
    "monthly_listeners",
    "member_since",
    "tracks_found",
]

TRACK_FIELDS = [
    "timestamp",
    "artist_name",
    "track_title",
    "track_url",
    "album_art",
    "plays",
    "likes",
    "reposts",
    "playlist_adds",
    "release_date",
]

LOAD_MORE_SELECTORS = [
    'button:has-text("Load More")',
    'button:has-text("Show More")',
    'button:has-text("View More")',
    'a:has-text("Load More")',
    'a:has-text("Show More")',
    '[class*="load-more"]',
    '[class*="show-more"]',
]

NOT_FOUND_PHRASES = [
    "page not found",
    "track not found",
    "artist not found",
    "this page doesn't exist",
    "this page does not exist",
    "sorry, we couldn't find",
    "404 not found",
]


# ============================================================
# GENERAL HELPERS
# ============================================================

def utc_now():
    return datetime.now(timezone.utc)


def timestamp_string(value=None):
    """Keep the original CSV timestamp format, using UTC."""
    value = value or utc_now()
    return value.strftime("%Y-%m-%d %H:%M:%S")


def missing(value):
    return value is None or str(value).strip().lower() in {
        "",
        "n/a",
        "na",
        "none",
        "null",
        "unknown",
    }


def extract_number(text):
    """
    Convert values such as:
      1,250 -> 1250
      1.2K  -> 1200
      3.5M  -> 3500000

    Invalid strings are returned as N/A rather than being
    accidentally accepted as metric values.
    """
    if missing(text):
        return "N/A"

    value = str(text).strip().replace(",", "")

    match = re.fullmatch(
        r"(\d+(?:\.\d+)?)\s*([KMB]?)",
        value,
        re.IGNORECASE,
    )

    if not match:
        return "N/A"

    number = float(match.group(1))
    suffix = match.group(2).upper()

    multiplier = {
        "": 1,
        "K": 1_000,
        "M": 1_000_000,
        "B": 1_000_000_000,
    }[suffix]

    return str(int(number * multiplier))


def normalize_url(href):
    if not href:
        return None

    href = href.strip()

    if href.startswith("/"):
        href = f"https://audiomack.com{href}"

    parsed = urlparse(href)

    if parsed.scheme not in ("http", "https"):
        return None

    if parsed.netloc.lower() not in {
        "audiomack.com",
        "www.audiomack.com",
    }:
        return None

    return href.split("?")[0].rstrip("/")


def navigate(page, url, attempts=MAX_NAVIGATION_ATTEMPTS):
    """Retry navigation for temporary network or page-load failures."""
    last_error = None

    for attempt in range(1, attempts + 1):
        try:
            response = page.goto(
                url,
                wait_until="domcontentloaded",
                timeout=PAGE_TIMEOUT,
            )

            if response and response.status >= 400:
                raise RuntimeError(
                    f"HTTP status {response.status} for {url}"
                )

            return True

        except Exception as error:
            last_error = error
            print(
                f"      Navigation attempt {attempt}/{attempts} failed: "
                f"{error}"
            )

            if attempt < attempts:
                time.sleep(3 * attempt)

    raise RuntimeError(
        f"Navigation failed after {attempts} attempts: {last_error}"
    )


def page_looks_not_found(page):
    try:
        body = page.locator("body").inner_text(timeout=10000).lower()
        title = page.title().lower()
        combined = f"{title}\n{body}"

        return any(
            phrase in combined
            for phrase in NOT_FOUND_PHRASES
        )

    except Exception:
        return False


def extract_image_url(page, selectors):
    for selector in selectors:
        try:
            element = page.locator(selector).first

            if element.count() == 0:
                continue

            for attribute in ("src", "data-src"):
                image_url = element.get_attribute(attribute)

                if image_url and image_url.startswith("http"):
                    return image_url

            style = element.get_attribute("style") or ""

            match = re.search(
                r'url\(["\']?([^"\')]+)["\']?\)',
                style,
            )

            if match and match.group(1).startswith("http"):
                return match.group(1)

        except Exception:
            continue

    return "N/A"


def extract_album_art(page):
    metadata_selectors = [
        'meta[property="og:image"]',
        'meta[name="twitter:image"]',
    ]

    for selector in metadata_selectors:
        try:
            element = page.locator(selector).first

            if element.count() > 0:
                image_url = element.get_attribute("content")

                if image_url and image_url.startswith("http"):
                    return image_url

        except Exception:
            continue

    return extract_image_url(
        page,
        [
            "img.SinglePageMusicCardImage",
            'img[data-testid="SinglePageMusicCardImage"]',
        ],
    )


def clean_track_title(title, artist_name):
    if missing(title):
        return "Unknown"

    title = str(title).strip()
    artist_name = str(artist_name).strip()

    if artist_name and title.lower().startswith(artist_name.lower()):
        title = title[len(artist_name):].strip()

    return title or "Unknown"


def extract_metric(text, patterns):
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)

        if match:
            value = extract_number(match.group(1))

            if value != "N/A":
                return value

    return "N/A"


def extract_release_date(page, all_text):
    selectors = [
        (
            'li.SinglePageMusicCardInfo-row:has-text("Release Date") '
            '.SinglePageMusicCardInfo-value span span'
        ),
        ".SinglePageMusicCardInfo-row .TooltipTitle span",
    ]

    date_pattern = (
        r"(January|February|March|April|May|June|July|August|"
        r"September|October|November|December)\s+"
        r"\d{1,2},?\s+\d{4}"
    )

    for selector in selectors:
        try:
            elements = page.locator(selector).all()

            for element in elements:
                value = element.inner_text().strip()
                match = re.search(date_pattern, value, re.IGNORECASE)

                if match:
                    return match.group(0)

        except Exception:
            continue

    lines = all_text.splitlines()

    for index, line in enumerate(lines):
        if "release date" in line.lower():
            for candidate in lines[index:index + 5]:
                match = re.search(
                    date_pattern,
                    candidate,
                    re.IGNORECASE,
                )

                if match:
                    return match.group(0)

    return "N/A"


# ============================================================
# CATALOG COLLECTION
# ============================================================


def get_full_catalog(page, artist_url):
    """
    Return:
      track_urls
      catalog_complete
      catalog_reason

    Improvements:
      - Allows more time for slow catalog loading.
      - Retries pagination when a click produces no immediate growth.
      - Checks whether Load More disappears or becomes disabled.
      - Never assumes that a failed click means the catalog is complete.
      - Preserves the strict catalog-completion requirement.
    """

    songs_url = f"{artist_url.rstrip('/')}/songs"

    # Pagination reliability settings
    MAX_RETRIES_PER_PAGE = 3
    GROWTH_TIMEOUT = 30
    READY_TIMEOUT = 15

    print(f"    Opening catalog: {songs_url}")

    navigate(page, songs_url)
    time.sleep(5)

    if page_looks_not_found(page):
        raise RuntimeError(
            "Artist catalog page appears to be unavailable"
        )

    clicks = 0
    catalog_complete = False
    catalog_reason = "Catalog completion could not be established"

    def get_load_more_control():
        """Find the first visible Load More control."""

        for selector in LOAD_MORE_SELECTORS:
            try:
                candidate = page.locator(selector).first

                if candidate.count() > 0 and candidate.is_visible():
                    return candidate

            except Exception:
                continue

        return None

    while True:

        current_count = page.locator(
            'a[href*="/song/"]'
        ).count()

        print(
            f"    Catalog currently shows {current_count} track links"
        )

        load_more = get_load_more_control()

        # No visible Load More control: natural end detected.
        if load_more is None:
            catalog_complete = True
            catalog_reason = (
                "No visible Load More control remains"
            )
            break

        if clicks >= MAX_LOAD_MORE_CLICKS:
            catalog_complete = False
            catalog_reason = (
                f"Reached the {MAX_LOAD_MORE_CLICKS}-click "
                "pagination limit while Load More remained"
            )
            break

        # Check whether the control is enabled.
        try:
            ready_start = time.time()
            is_enabled = load_more.is_enabled()

            while (
                not is_enabled
                and time.time() - ready_start < READY_TIMEOUT
            ):
                time.sleep(1)

                load_more = get_load_more_control()

                if load_more is None:
                    break

                is_enabled = load_more.is_enabled()

            if load_more is None:
                catalog_complete = True
                catalog_reason = (
                    "Load More disappeared while waiting"
                )
                break

            if not is_enabled:
                catalog_complete = False
                catalog_reason = (
                    "Load More remained disabled after waiting; "
                    "catalog completion could not be verified"
                )
                break

        except Exception as error:
            catalog_complete = False
            catalog_reason = (
                f"Could not verify Load More control state: {error}"
            )
            break

        # Retry pagination if the catalog does not grow.
        increased = False

        for attempt in range(1, MAX_RETRIES_PER_PAGE + 1):

            if clicks >= MAX_LOAD_MORE_CLICKS:
                break

            try:
                print(
                    f"    Loading another catalog page "
                    f"(attempt {attempt}/{MAX_RETRIES_PER_PAGE})..."
                )

                load_more = get_load_more_control()

                if load_more is None:
                    catalog_complete = True
                    catalog_reason = (
                        "Load More disappeared before the next click"
                    )
                    break

                if not load_more.is_enabled():
                    catalog_complete = False
                    catalog_reason = (
                        "Load More became disabled before clicking; "
                        "catalog completion could not be verified"
                    )
                    break

                load_more.click(timeout=20000)
                clicks += 1

                # Allow slow networks and dynamic rendering time.
                wait_start = time.time()

                while time.time() - wait_start < GROWTH_TIMEOUT:

                    time.sleep(1)

                    new_count = page.locator(
                        'a[href*="/song/"]'
                    ).count()

                    if new_count > current_count:
                        increased = True
                        print(
                            f"    Catalog grew: "
                            f"{current_count} -> {new_count}"
                        )
                        break

                if increased:
                    break

                # Give the page a little extra time to update
                # its pagination control.
                time.sleep(3)

                updated_control = get_load_more_control()

                # A disappearing control is evidence that the
                # catalog has reached its natural end.
                if updated_control is None:
                    catalog_complete = True
                    catalog_reason = (
                        "Load More disappeared after pagination"
                    )
                    break

                # A disabled control is not automatically treated
                # as a completed catalog.
                if not updated_control.is_enabled():
                    catalog_complete = False
                    catalog_reason = (
                        "Load More became disabled after clicking; "
                        "catalog completion could not be verified"
                    )
                    break

                print(
                    "    Catalog did not grow yet; "
                    "checking again..."
                )

            except Exception as error:

                print(
                    f"    Pagination attempt {attempt} failed: {error}"
                )

                time.sleep(3)

        if catalog_complete:
            break

        if increased:
            # Successfully loaded another batch.
            continue

        if clicks >= MAX_LOAD_MORE_CLICKS:
            catalog_complete = False
            catalog_reason = (
                f"Reached the {MAX_LOAD_MORE_CLICKS}-click "
                "pagination limit without establishing completion"
            )
            break

        catalog_complete = False
        catalog_reason = (
            f"Load More remained available but the catalog "
            f"did not grow after {MAX_RETRIES_PER_PAGE} attempts"
        )
        break

    # Collect unique track URLs from the catalog currently loaded.
    track_urls = []
    seen_urls = set()

    for element in page.locator('a[href*="/song/"]').all():
        try:
            href = element.get_attribute("href")
            normalized = normalize_url(href)

            if not normalized:
                continue

            if "/song/" not in normalized.lower():
                continue

            if normalized not in seen_urls:
                seen_urls.add(normalized)
                track_urls.append(normalized)

        except Exception:
            continue

    if MAX_TRACKS_PER_ARTIST > 0:
        track_urls = track_urls[:MAX_TRACKS_PER_ARTIST]

        if len(track_urls) >= MAX_TRACKS_PER_ARTIST:
            catalog_complete = False
            catalog_reason = (
                f"Track limit of {MAX_TRACKS_PER_ARTIST} was applied"
            )

    print(f"    Pagination clicks used: {clicks}")
    print(f"    Unique track URLs collected: {len(track_urls)}")
    print(f"    Catalog status: {catalog_reason}")

    return track_urls, catalog_complete, catalog_reason

# ============================================================
# ARTIST SCRAPING
# ============================================================

def scrape_artist_page(page, url, run_timestamp):
    print(f"\nScraping artist: {url}")

    try:
        navigate(page, url)
        time.sleep(4)

        if page_looks_not_found(page):
            raise RuntimeError("Artist page appears to be unavailable")

        all_text = page.locator("body").inner_text()

        # Artist identity
        artist_name = None

        for selector in [
            "a.ArtistSidebar-name-link",
            "h1",
        ]:
            try:
                element = page.locator(selector).first

                if element.count() > 0:
                    value = element.inner_text().strip()

                    if value:
                        artist_name = value
                        break

            except Exception:
                continue

        if not artist_name:
            title = page.title()

            if " - " in title:
                artist_name = title.split(" - ")[0].strip()

        if not artist_name or artist_name.lower() in {
            "unknown",
            "error",
        }:
            raise RuntimeError("Could not verify artist identity")

        print(f"    Artist: {artist_name}")

        profile_image = extract_image_url(
            page,
            [
                "img.ArtistAvatar",
                'img[class*="ArtistAvatar"]',
            ],
        )

        # These are the corrected metric patterns from your V6 scraper.
        followers = extract_metric(
            all_text,
            [
                r"[Ff]ollowers?\s*[:\-]?\s*([\d,.KMB]+)",
            ],
        )

        total_plays = extract_metric(
            all_text,
            [
                r"[Tt]otal\s*[Aa]ccount\s*[Pp]lays?"
                r"\s*[:\-]?\s*([\d,.KMB]+)",
            ],
        )

        monthly_listeners = extract_metric(
            all_text,
            [
                r"([\d,.KMB]+)\s*[Mm]onthly\s*[Ll]isteners?",
                r"[Mm]onthly\s*[Ll]isteners?"
                r"\s*[:\-]?\s*([\d,.KMB]+)",
            ],
        )

        member_since = "N/A"

        member_patterns = [
            r"Member since:?\s*(\w+\s+\d{1,2},?\s+\d{4})",
            r"Joined:?\s*(\w+\s+\d{1,2},?\s+\d{4})",
            r"Member Since:?\s*(\w+\s+\d{1,2},?\s+\d{4})",
        ]

        for pattern in member_patterns:
            match = re.search(pattern, all_text, re.IGNORECASE)

            if match:
                member_since = match.group(1)
                break

        if member_since == "N/A":
            try:
                sidebar = page.locator(
                    ".ArtistSidebar-info, .artist-info, [class*='sidebar']"
                ).first

                if sidebar.count() > 0:
                    sidebar_text = sidebar.inner_text()

                    for pattern in member_patterns:
                        match = re.search(
                            pattern,
                            sidebar_text,
                            re.IGNORECASE,
                        )

                        if match:
                            member_since = match.group(1)
                            break

            except Exception:
                pass

        # Catalog collection
        if SCRAPE_FULL_CATALOG:
            track_urls, catalog_complete, catalog_reason = (
                get_full_catalog(page, url)
            )
        else:
            track_urls = []

            for element in page.locator('a[href*="/song/"]').all():
                try:
                    normalized = normalize_url(
                        element.get_attribute("href")
                    )

                    if normalized and normalized not in track_urls:
                        track_urls.append(normalized)

                except Exception:
                    continue

            if MAX_TRACKS_PER_ARTIST > 0:
                track_urls = track_urls[:MAX_TRACKS_PER_ARTIST]

            catalog_complete = False
            catalog_reason = "Full catalog mode is disabled"

        artist_data = {
            "timestamp": run_timestamp,
            "artist_name": artist_name,
            "url": url,
            "profile_image": profile_image,
            "followers": followers,
            "total_plays": total_plays,
            "monthly_listeners": monthly_listeners,
            "member_since": member_since,
            "tracks_found": len(track_urls),
        }

        print(
            f"    Followers: {followers} | "
            f"Account plays: {total_plays} | "
            f"Monthly listeners: {monthly_listeners}"
        )

        return {
            "success": True,
            "artist": artist_data,
            "track_urls": track_urls,
            "catalog_complete": catalog_complete,
            "catalog_reason": catalog_reason,
            "error": None,
        }

    except Exception as error:
        print(f"    ARTIST FAILURE: {error}")

        return {
            "success": False,
            "artist": None,
            "track_urls": [],
            "catalog_complete": False,
            "catalog_reason": "Artist scrape failed",
            "error": str(error),
        }


# ============================================================
# TRACK SCRAPING
# ============================================================

def scrape_track_page(page, track_url, artist_name, run_timestamp):
    try:
        normalized_url = normalize_url(track_url)

        if not normalized_url or "/song/" not in normalized_url.lower():
            raise RuntimeError("Invalid Audiomack track URL")

        print(f"      Track: {normalized_url}")

        navigate(page, normalized_url)
        time.sleep(2)

        if page_looks_not_found(page):
            raise RuntimeError("Track page appears to be unavailable")

        all_text = page.locator("body").inner_text()

        # Track title
        track_title = None

        try:
            h1 = page.locator("h1").first

            if h1.count() > 0:
                value = h1.inner_text().strip()

                if value:
                    track_title = value

        except Exception:
            pass

        if not track_title:
            title = page.title()

            if " - " in title:
                parts = title.split(" - ")

                if len(parts) > 1:
                    track_title = parts[1].split("|")[0].strip()

        if not track_title:
            track_title = (
                normalized_url.rstrip("/").split("/")[-1]
                .replace("-", " ")
                .title()
            )

        track_title = clean_track_title(
            track_title,
            artist_name,
        )

        if track_title.lower() in {"unknown", "error", ""}:
            raise RuntimeError("Could not establish a usable track title")

        album_art = extract_album_art(page)

        plays = extract_metric(
            all_text,
            [
                r"([\d,.KMB]+)\s*[Tt]otal\s*[Pp]lays?",
                r"[Tt]otal\s*[Pp]lays?\s*[:\-]?\s*([\d,.KMB]+)",
                (
                    r"(?<!Playlist\s)(?<!playlist\s)"
                    r"([\d,.KMB]+)\s*[Pp]lays?(?!\s*Adds)"
                ),
            ],
        )

        likes = extract_metric(
            all_text,
            [
                r"([\d,.KMB]+)\s*[Ff]avorites?",
                r"([\d,.KMB]+)\s*[Ll]ikes?",
                r"[Ff]avorites?\s*[:\-]?\s*([\d,.KMB]+)",
                r"[Ll]ikes?\s*[:\-]?\s*([\d,.KMB]+)",
            ],
        )

        playlist_adds = extract_metric(
            all_text,
            [
                r"([\d,.KMB]+)\s*[Pp]laylist\s*[Aa]dds?",
                r"[Pp]laylist\s*[Aa]dds?\s*[:\-]?\s*([\d,.KMB]+)",
            ],
        )

        reposts = extract_metric(
            all_text,
            [
                r"([\d,.KMB]+)\s*[Rr]eposts?",
                r"([\d,.KMB]+)\s*[Ss]hares?",
                r"[Rr]eposts?\s*[:\-]?\s*([\d,.KMB]+)",
            ],
        )

        release_date = extract_release_date(page, all_text)

        track_data = {
            "timestamp": run_timestamp,
            "artist_name": artist_name,
            "track_title": track_title,
            "track_url": normalized_url,
            "album_art": album_art,
            "plays": plays,
            "likes": likes,
            "reposts": reposts,
            "playlist_adds": playlist_adds,
            "release_date": release_date,
        }

        print(
            f"        Plays: {plays} | "
            f"Likes: {likes} | "
            f"Playlist adds: {playlist_adds}"
        )

        return track_data, None

    except Exception as error:
        print(f"        TRACK FAILURE: {error}")
        return None, str(error)


# ============================================================
# OUTPUT AND VALIDATION
# ============================================================

def write_csv(filepath, fieldnames, rows):
    with open(filepath, "w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(
            file,
            fieldnames=fieldnames,
            extrasaction="ignore",
        )

        writer.writeheader()
        writer.writerows(rows)


def build_run_status(
    artist_results,
    all_artist_data,
    all_track_data,
    track_failures,
    run_started_at,
    run_finished_at,
):
    successful_artists = sum(
        1 for result in artist_results.values()
        if result["success"]
    )

    failed_artists = len(ARTISTS) - successful_artists

    incomplete_catalogs = [
        url
        for url, result in artist_results.items()
        if result["success"] and not result["catalog_complete"]
    ]

    discovered_tracks = sum(
        len(result["track_urls"])
        for result in artist_results.values()
        if result["success"]
    )

    failed_track_count = len(track_failures)

    all_artists_succeeded = successful_artists == len(ARTISTS)
    all_catalogs_complete = (
        len(incomplete_catalogs) == 0
        and SCRAPE_FULL_CATALOG
    )
    all_tracks_succeeded = (
        failed_track_count == 0
        and len(all_track_data) == discovered_tracks
    )

    baseline_approved = (
        all_artists_succeeded
        and all_catalogs_complete
        and all_tracks_succeeded
    )

    if baseline_approved:
        status = "succeeded"
    elif successful_artists == 0:
        status = "failed"
    else:
        status = "partial"

    artist_details = []

    for url in ARTISTS:
        result = artist_results.get(url, {})

        artist_details.append({
            "url": url,
            "success": result.get("success", False),
            "artist_name": (
                result.get("artist") or {}
            ).get("artist_name"),
            "tracks_discovered": len(
                result.get("track_urls", [])
            ),
            "catalog_complete": result.get(
                "catalog_complete",
                False,
            ),
            "catalog_reason": result.get(
                "catalog_reason",
                "Not completed",
            ),
            "error": result.get("error"),
        })

    return {
        "project": "Liberian Pulse - Music Analytics",
        "scraper_version": "V7 Validated Baseline",
        "status": status,
        "baseline_approved": baseline_approved,
        "snapshot_date": run_started_at.strftime("%Y-%m-%d"),
        "started_at_utc": run_started_at.isoformat(),
        "finished_at_utc": run_finished_at.isoformat(),
        "configuration": {
            "expected_artists": len(ARTISTS),
            "max_tracks_per_artist": MAX_TRACKS_PER_ARTIST,
            "full_catalog_mode": SCRAPE_FULL_CATALOG,
            "max_load_more_clicks": MAX_LOAD_MORE_CLICKS,
            "navigation_attempts": MAX_NAVIGATION_ATTEMPTS,
        },
        "summary": {
            "artists_expected": len(ARTISTS),
            "artists_succeeded": successful_artists,
            "artists_failed": failed_artists,
            "tracks_discovered": discovered_tracks,
            "tracks_scraped": len(all_track_data),
            "tracks_failed": failed_track_count,
            "catalogs_incomplete": len(incomplete_catalogs),
        },
        "validation": {
            "all_artists_succeeded": all_artists_succeeded,
            "all_catalogs_complete": all_catalogs_complete,
            "all_tracks_succeeded": all_tracks_succeeded,
            "missing_metrics_are_allowed": True,
            "baseline_approved": baseline_approved,
        },
        "incomplete_catalog_urls": incomplete_catalogs,
        "track_failures": track_failures,
        "artists": artist_details,
    }


# ============================================================
# MAIN
# ============================================================

def main():
    run_started_at = utc_now()
    run_timestamp = timestamp_string(run_started_at)
    run_id = run_started_at.strftime("%Y%m%d_%H%M%S")

    output_dir = Path("baseline_staging") / run_id
    output_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 65)
    print("L-I-BIZZLE SCRAPER V7 - VALIDATED BASELINE")
    print("=" * 65)
    print(f"Artists to process: {len(ARTISTS)}")
    print(f"Full catalog mode: {SCRAPE_FULL_CATALOG}")
    print(f"Maximum tracks per artist: {MAX_TRACKS_PER_ARTIST or 'ALL'}")
    print(f"Run timestamp (UTC): {run_timestamp}")
    print(f"Staging folder: {output_dir}")
    print("=" * 65)

    all_artist_data = []
    all_track_data = []

    artist_results = {}
    track_failures = []

    browser = None

    try:
        with sync_playwright() as playwright:
            print("\nLaunching browser...")

            browser = playwright.chromium.launch(
                headless=True,
                args=[
                    "--disable-blink-features=AutomationControlled"
                ],
            )

            context = browser.new_context(
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/120.0.0.0 Safari/537.36"
                ),
                viewport={
                    "width": 1920,
                    "height": 1080,
                },
            )

            page = context.new_page()

            for index, artist_url in enumerate(ARTISTS, 1):
                print("\n" + "=" * 60)
                print(f"ARTIST {index}/{len(ARTISTS)}")
                print("=" * 60)

                result = scrape_artist_page(
                    page,
                    artist_url,
                    run_timestamp,
                )

                artist_results[artist_url] = result

                if not result["success"]:
                    print("Artist skipped because its page failed validation.")
                    continue

                artist_data = result["artist"]
                track_urls = result["track_urls"]

                all_artist_data.append(artist_data)

                artist_name = artist_data["artist_name"]

                print(
                    f"\nScraping {len(track_urls)} tracks "
                    f"for {artist_name}..."
                )

                for track_index, track_url in enumerate(
                    track_urls,
                    1,
                ):
                    print(
                        f"    [{track_index}/{len(track_urls)}]"
                    )

                    track_data, error = scrape_track_page(
                        page,
                        track_url,
                        artist_name,
                        run_timestamp,
                    )

                    if track_data:
                        all_track_data.append(track_data)
                    else:
                        track_failures.append({
                            "artist_url": artist_url,
                            "artist_name": artist_name,
                            "track_url": track_url,
                            "error": error,
                        })

                    time.sleep(1)

                if index < len(ARTISTS):
                    print("\nWaiting before next artist...")
                    time.sleep(3)

    except Exception as error:
        print(f"\nFATAL SCRAPER ERROR: {error}")

        track_failures.append({
            "artist_url": None,
            "artist_name": None,
            "track_url": None,
            "error": f"Fatal scraper error: {error}",
        })

    finally:
        if browser:
            try:
                browser.close()
            except Exception:
                pass

    run_finished_at = utc_now()

    # Save collected data to this run's staging folder.
    # These files are diagnostic until the manifest approves the run.

    artist_filename = (
        f"audiomack_artists_{run_id}.csv"
    )

    track_filename = (
        f"audiomack_tracks_{run_id}.csv"
    )

    write_csv(
        output_dir / artist_filename,
        ARTIST_FIELDS,
        all_artist_data,
    )

    write_csv(
        output_dir / track_filename,
        TRACK_FIELDS,
        all_track_data,
    )

    manifest = build_run_status(
        artist_results,
        all_artist_data,
        all_track_data,
        track_failures,
        run_started_at,
        run_finished_at,
    )

    manifest["output_files"] = {
        "artists_csv": artist_filename,
        "tracks_csv": track_filename,
    }

    manifest_path = output_dir / "baseline_status.json"

    with open(manifest_path, "w", encoding="utf-8") as file:
        json.dump(
            manifest,
            file,
            indent=2,
            ensure_ascii=False,
        )

    # Final report
    summary = manifest["summary"]

    print("\n" + "=" * 65)
    print("BASELINE SCRAPE SUMMARY")
    print("=" * 65)

    print(
        f"Artists successful: "
        f"{summary['artists_succeeded']}/{summary['artists_expected']}"
    )

    print(f"Artists failed: {summary['artists_failed']}")
    print(f"Tracks discovered: {summary['tracks_discovered']}")
    print(f"Tracks scraped: {summary['tracks_scraped']}")
    print(f"Tracks failed: {summary['tracks_failed']}")
    print(f"Incomplete catalogs: {summary['catalogs_incomplete']}")

    print("-" * 65)
    print(f"Run status: {manifest['status'].upper()}")
    print(
        f"Baseline approved: "
        f"{'YES' if manifest['baseline_approved'] else 'NO'}"
    )
    print("-" * 65)

    print(f"Artist CSV: {output_dir / artist_filename}")
    print(f"Track CSV: {output_dir / track_filename}")
    print(f"Manifest: {manifest_path}")

    if manifest["baseline_approved"]:
        print("\nSUCCESS: This run passed baseline validation.")
        print("It is ready for manual review before Day 1 approval.")
    else:
        print("\nWARNING: This run is NOT approved as the Day 1 baseline.")
        print("Review baseline_status.json before attempting an import.")

    print("=" * 65)

    # Daily monitoring accepts partial runs.
    # The manifest records whether the run succeeded,
    # was partial, or failed. The Supabase uploader
    # will save that status along with successful data.
    print(
        f"\nScrape finished with status: "
        f"{manifest['status'].upper()}"
    )


if __name__ == "__main__":
    main()