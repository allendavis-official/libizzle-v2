import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { createClient } from "@supabase/supabase-js";

const ROOT = process.cwd();

const ARTISTS_FILE = path.join(
  ROOT,
  "data/baseline_staging/20261214_124104/audiomack_artists_20261214_124104.csv",
);

const TRACKS_FILE = path.join(
  ROOT,
  "data/baseline_staging/20261214_124104/audiomack_tracks_20261214_124104.csv",
);

const SNAPSHOT_DATE = "2026-12-14";
const SCRAPE_STARTED_AT = "2026-12-14T12:41:04.206506+00:00";
const SCRAPE_FINISHED_AT = "2026-12-14T13:01:43.229854+00:00";
const DRY_RUN = process.argv.includes("--dry-run");

function readCsv(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found: ${filePath}`);
  }

  const content = fs.readFileSync(filePath, "utf8");
  const result = Papa.parse(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  if (result.errors.length) {
    throw new Error(
      `CSV parsing failed for ${path.basename(filePath)}: ${JSON.stringify(result.errors)}`,
    );
  }

  return result.data;
}

function cleanString(value) {
  if (value === undefined || value === null) return null;

  const cleaned = String(value).trim();

  if (
    !cleaned ||
    ["N/A", "NA", "NULL", "NONE"].includes(cleaned.toUpperCase())
  ) {
    return null;
  }

  return cleaned;
}

function numberOrNull(value) {
  const cleaned = cleanString(value);
  if (cleaned === null) return null;

  const number = Number(cleaned.replace(/,/g, ""));

  if (!Number.isFinite(number)) {
    throw new Error(`Invalid numeric value: ${value}`);
  }

  return number;
}

function timestampToIso(value) {
  const cleaned = cleanString(value);

  if (!cleaned) {
    throw new Error("A CSV row is missing its timestamp.");
  }

  // The scraper's CSV timestamps have no timezone suffix.
  // This baseline was recorded in UTC.
  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(cleaned);
  const date = new Date(hasTimezone ? cleaned : `${cleaned}Z`);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid timestamp: ${value}`);
  }

  return date.toISOString();
}

function assertColumns(rows, requiredColumns, label) {
  if (!rows.length) {
    throw new Error(`${label} CSV contains no records.`);
  }

  const actualColumns = Object.keys(rows[0]);

  for (const column of requiredColumns) {
    if (!actualColumns.includes(column)) {
      throw new Error(`${label} CSV is missing column: ${column}`);
    }
  }
}

function assertUnique(rows, field, label) {
  const values = rows.map((row) => cleanString(row[field]));
  const valid = values.filter(Boolean);

  if (valid.length !== rows.length) {
    throw new Error(`${label} contains missing ${field} values.`);
  }

  if (new Set(valid).size !== valid.length) {
    throw new Error(`${label} contains duplicate ${field} values.`);
  }
}

function validateData(artists, tracks) {
  assertColumns(
    artists,
    [
      "timestamp",
      "artist_name",
      "url",
      "profile_image",
      "followers",
      "total_plays",
      "monthly_listeners",
      "member_since",
      "tracks_found",
    ],
    "Artists",
  );

  assertColumns(
    tracks,
    [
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
    ],
    "Tracks",
  );

  assertUnique(artists, "url", "Artists");
  assertUnique(tracks, "track_url", "Tracks");

  const artistNames = new Set(
    artists.map((artist) => cleanString(artist.artist_name)),
  );

  const missingArtists = [
    ...new Set(
      tracks
        .map((track) => cleanString(track.artist_name))
        .filter((name) => !artistNames.has(name)),
    ),
  ];

  if (missingArtists.length) {
    throw new Error(
      `Tracks reference artists missing from the artist CSV: ${missingArtists.join(", ")}`,
    );
  }

  const artistNameCounts = new Map();

  for (const artist of artists) {
    const name = cleanString(artist.artist_name);
    artistNameCounts.set(name, (artistNameCounts.get(name) || 0) + 1);
  }

  const duplicateNames = [...artistNameCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([name]) => name);

  if (duplicateNames.length) {
    throw new Error(
      `Artist names are not unique; cannot safely link tracks: ${duplicateNames.join(", ")}`,
    );
  }

  for (const artist of artists) {
    timestampToIso(artist.timestamp);
    numberOrNull(artist.followers);
    numberOrNull(artist.total_plays);
    numberOrNull(artist.monthly_listeners);
    numberOrNull(artist.tracks_found);
  }

  for (const track of tracks) {
    timestampToIso(track.timestamp);
    numberOrNull(track.plays);
    numberOrNull(track.likes);
    numberOrNull(track.reposts);
    numberOrNull(track.playlist_adds);
  }
}

async function main() {
  console.log("\n========================================");
  console.log("LIBERIAN PULSE - BASELINE IMPORT");
  console.log("========================================\n");

  const artistsCsv = readCsv(ARTISTS_FILE);
  const tracksCsv = readCsv(TRACKS_FILE);

  validateData(artistsCsv, tracksCsv);

  console.log(`Snapshot date: ${SNAPSHOT_DATE}`);
  console.log(`Artists to import: ${artistsCsv.length}`);
  console.log(`Tracks to import: ${tracksCsv.length}`);
  console.log("CSV validation: PASSED");
  console.log("Artist/track relationships: PASSED");

  if (DRY_RUN) {
    console.log("\nDRY RUN ONLY");
    console.log("No Supabase records were changed.");
    console.log("The files passed the import validation checks.");
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SECRET_KEY. Check .env.local.",
    );
  }

  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  // 1. Upsert artists.
  const artistRows = artistsCsv.map((row) => {
    const timestamp = timestampToIso(row.timestamp);

    return {
      audiomack_url: cleanString(row.url),
      artist_name: cleanString(row.artist_name),
      profile_image: cleanString(row.profile_image),
      followers: numberOrNull(row.followers),
      total_plays: numberOrNull(row.total_plays),
      monthly_listeners: numberOrNull(row.monthly_listeners),
      member_since: cleanString(row.member_since),
      tracks_found: numberOrNull(row.tracks_found),
      first_seen_at: timestamp,
      last_seen_at: timestamp,
      last_scraped_at: timestamp,
      is_active: true,
    };
  });

  const { error: artistUpsertError } = await supabase
    .from("artists")
    .upsert(artistRows, { onConflict: "audiomack_url" });

  if (artistUpsertError) throw artistUpsertError;

  console.log("Artists upserted.");

  // 2. Retrieve artist IDs for track relationships.
  const artistUrls = artistRows.map((artist) => artist.audiomack_url);

  const { data: savedArtists, error: artistReadError } = await supabase
    .from("artists")
    .select("id, audiomack_url, artist_name")
    .in("audiomack_url", artistUrls);

  if (artistReadError) throw artistReadError;

  const artistIdByName = new Map(
    savedArtists.map((artist) => [artist.artist_name, artist.id]),
  );

  if (savedArtists.length !== artistRows.length) {
    throw new Error(
      `Expected ${artistRows.length} saved artists, found ${savedArtists.length}.`,
    );
  }

  // 3. Upsert tracks.
  const trackRows = tracksCsv.map((row) => {
    const timestamp = timestampToIso(row.timestamp);
    const artistName = cleanString(row.artist_name);
    const artistId = artistIdByName.get(artistName);

    if (!artistId) {
      throw new Error(
        `Could not resolve Supabase artist ID for ${artistName}.`,
      );
    }

    return {
      artist_id: artistId,
      artist_name: artistName,
      track_url: cleanString(row.track_url),
      track_title: cleanString(row.track_title),
      album_art: cleanString(row.album_art),
      plays: numberOrNull(row.plays),
      likes: numberOrNull(row.likes),
      reposts: numberOrNull(row.reposts),
      playlist_adds: numberOrNull(row.playlist_adds),
      engagement_rate: null,
      release_date: cleanString(row.release_date),
      first_seen_at: timestamp,
      last_seen_at: timestamp,
      last_scraped_at: timestamp,
      is_active: true,
    };
  });

  const { error: trackUpsertError } = await supabase
    .from("tracks")
    .upsert(trackRows, { onConflict: "track_url" });

  if (trackUpsertError) throw trackUpsertError;

  console.log("Tracks upserted.");

  // 4. Retrieve track IDs for daily metric relationships.
  const trackUrls = trackRows.map((track) => track.track_url);

  const { data: savedTracks, error: trackReadError } = await supabase
    .from("tracks")
    .select("id, track_url")
    .in("track_url", trackUrls);

  if (trackReadError) throw trackReadError;

  const trackIdByUrl = new Map(
    savedTracks.map((track) => [track.track_url, track.id]),
  );

  if (savedTracks.length !== trackRows.length) {
    throw new Error(
      `Expected ${trackRows.length} saved tracks, found ${savedTracks.length}.`,
    );
  }

  // 5. Create artist daily snapshots.
  const artistMetricRows = artistsCsv.map((row) => {
    const artistId = artistIdByName.get(cleanString(row.artist_name));

    return {
      artist_id: artistId,
      snapshot_date: SNAPSHOT_DATE,
      followers: numberOrNull(row.followers),
      total_plays: numberOrNull(row.total_plays),
      monthly_listeners: numberOrNull(row.monthly_listeners),
      tracks_found: numberOrNull(row.tracks_found),
      recorded_at: timestampToIso(row.timestamp),
    };
  });

  const { error: artistMetricsError } = await supabase
    .from("artist_daily_metrics")
    .upsert(artistMetricRows, {
      onConflict: "artist_id,snapshot_date",
    });

  if (artistMetricsError) throw artistMetricsError;

  console.log("Artist daily metrics saved.");

  // 6. Create track daily snapshots.
  const trackMetricRows = tracksCsv.map((row) => {
    const trackId = trackIdByUrl.get(cleanString(row.track_url));

    if (!trackId) {
      throw new Error(
        `Could not resolve Supabase track ID for ${row.track_url}.`,
      );
    }

    return {
      track_id: trackId,
      snapshot_date: SNAPSHOT_DATE,
      plays: numberOrNull(row.plays),
      likes: numberOrNull(row.likes),
      reposts: numberOrNull(row.reposts),
      playlist_adds: numberOrNull(row.playlist_adds),
      engagement_rate: null,
      recorded_at: timestampToIso(row.timestamp),
    };
  });

  const { error: trackMetricsError } = await supabase
    .from("track_daily_metrics")
    .upsert(trackMetricRows, {
      onConflict: "track_id,snapshot_date",
    });

  if (trackMetricsError) throw trackMetricsError;

  console.log("Track daily metrics saved.");

  // 7. Record the accepted, but originally partial, scrape run.
  const { error: runError } = await supabase.from("scrape_runs").insert({
    started_at: SCRAPE_STARTED_AT,
    completed_at: SCRAPE_FINISHED_AT,
    status: "partial",
    artists_scraped: artistsCsv.length,
    tracks_scraped: tracksCsv.length,
    error_message:
      "Accepted initial dataset. Original scrape had one failed track (Jaredo - Cinderella), which was not imported. Three artists had zero tracks discovered in this run.",
  });

  if (runError) throw runError;

  console.log("\n========================================");
  console.log("BASELINE IMPORT COMPLETED");
  console.log("========================================");
  console.log(`Artists: ${artistsCsv.length}`);
  console.log(`Artist daily snapshots: ${artistMetricRows.length}`);
  console.log(`Tracks: ${trackRows.length}`);
  console.log(`Track daily snapshots: ${trackMetricRows.length}`);
  console.log("Scrape run recorded with status: partial");
  console.log("========================================\n");
}

main().catch((error) => {
  console.error("\nBASELINE IMPORT FAILED");
  console.error(error.message || error);
  process.exitCode = 1;
});
