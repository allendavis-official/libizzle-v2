import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PAGE_SIZE = 1000;

async function fetchAllRows(query) {
  let rows = [];
  let from = 0;

  while (true) {
    const { data, error } = await query.range(from, from + PAGE_SIZE - 1);

    if (error) throw error;

    rows = rows.concat(data || []);

    if (!data || data.length < PAGE_SIZE) break;

    from += PAGE_SIZE;
  }

  return rows;
}

function getSnapshotHistory(rows, idField) {
  const history = new Map();

  for (const row of rows) {
    const id = row[idField];

    if (!history.has(id)) {
      history.set(id, []);
    }

    history.get(id).push(row);
  }

  return history;
}

function calculateChange(current, previous, days) {
  if (current == null || previous == null) {
    return {
      change: null,
      percent: null,
      velocity: null,
    };
  }

  const change = Number(current) - Number(previous);

  return {
    change,
    percent: Number(previous) !== 0 ? (change / Number(previous)) * 100 : null,
    velocity: change / days,
  };
}

function getDaysBetween(current, previous) {
  if (!current || !previous) return 1;

  const difference = new Date(current).getTime() - new Date(previous).getTime();

  return Math.max(1, difference / (1000 * 60 * 60 * 24));
}

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const [
      { data: artists, error: artistsError },
      { data: tracks, error: tracksError },
      artistSnapshots,
      trackSnapshots,
    ] = await Promise.all([
      supabase.from("artists").select("*"),
      supabase.from("tracks").select("*"),
      fetchAllRows(
        supabase
          .from("artist_daily_metrics")
          .select("*")
          .order("snapshot_date", { ascending: false })
          .order("recorded_at", { ascending: false }),
      ),
      fetchAllRows(
        supabase
          .from("track_daily_metrics")
          .select("*")
          .order("snapshot_date", { ascending: false })
          .order("recorded_at", { ascending: false }),
      ),
    ]);

    if (artistsError) throw artistsError;
    if (tracksError) throw tracksError;

    const artistHistory = getSnapshotHistory(artistSnapshots, "artist_id");

    const trackHistory = getSnapshotHistory(trackSnapshots, "track_id");

    const artistGrowthData = (artists || []).map((artist) => {
      const history = artistHistory.get(artist.id) || [];
      const latest = history[0];
      const previous = history[1];

      const days = getDaysBetween(
        latest?.snapshot_date,
        previous?.snapshot_date,
      );

      const followers = calculateChange(
        latest?.followers,
        previous?.followers,
        days,
      );

      const plays = calculateChange(
        latest?.total_plays,
        previous?.total_plays,
        days,
      );

      const listeners = calculateChange(
        latest?.monthly_listeners,
        previous?.monthly_listeners,
        days,
      );

      return {
        ...artist,
        url: artist.audiomack_url,
        followers: latest?.followers ?? artist.followers,
        total_plays: latest?.total_plays ?? artist.total_plays,
        monthly_listeners:
          latest?.monthly_listeners ?? artist.monthly_listeners,
        tracks_found: latest?.tracks_found ?? artist.tracks_found,
        snapshot_date: latest?.snapshot_date ?? null,
        followers_growth: followers.change,
        followers_growth_percent: followers.percent,
        followers_velocity: followers.velocity,
        total_plays_growth: plays.change,
        total_plays_growth_percent: plays.percent,
        total_plays_velocity: plays.velocity,
        monthly_listeners_growth: listeners.change,
      };
    });

    const trackGrowthData = (tracks || []).map((track) => {
      const history = trackHistory.get(track.id) || [];
      const latest = history[0];
      const previous = history[1];

      const days = getDaysBetween(
        latest?.snapshot_date,
        previous?.snapshot_date,
      );

      const plays = calculateChange(latest?.plays, previous?.plays, days);

      const likes = calculateChange(latest?.likes, previous?.likes, days);

      const reposts = calculateChange(latest?.reposts, previous?.reposts, days);

      const playlistAdds = calculateChange(
        latest?.playlist_adds,
        previous?.playlist_adds,
        days,
      );

      const currentPlays = Number(latest?.plays ?? track.plays ?? 0);
      const currentLikes = Number(latest?.likes ?? track.likes ?? 0);
      const currentReposts = Number(latest?.reposts ?? track.reposts ?? 0);
      const currentPlaylistAdds = Number(
        latest?.playlist_adds ?? track.playlist_adds ?? 0,
      );

      const engagementRate =
        currentPlays > 0
          ? ((currentLikes + currentReposts + currentPlaylistAdds) /
              currentPlays) *
            100
          : 0;

      const playsVelocity = plays.velocity ?? 0;

      return {
        ...track,
        plays: currentPlays,
        likes: currentLikes,
        reposts: currentReposts,
        playlist_adds: currentPlaylistAdds,
        timestamp: track.last_scraped_at || track.last_seen_at,
        snapshot_date: latest?.snapshot_date ?? null,
        engagement_rate: engagementRate,
        plays_growth: plays.change,
        plays_growth_percent: plays.percent,
        plays_velocity: playsVelocity,
        likes_growth: likes.change,
        reposts_growth: reposts.change,
        playlist_adds_growth: playlistAdds.change,
        // Uses daily play growth as the sortable hotness indicator.
        hotness_score: playsVelocity,
      };
    });

    const hasGrowthData =
      artistSnapshots.length > 0 || trackSnapshots.length > 0;

    return NextResponse.json(
      {
        artists: artistGrowthData,
        tracks: trackGrowthData,
        hasGrowthData,
        artistFile: null,
        trackFile: null,
        source: "supabase",
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
          Pragma: "no-cache",
          Expires: "0",
        },
      },
    );
  } catch (error) {
    console.error("Error loading growth data:", error);

    return NextResponse.json(
      {
        error: "Failed to load growth data.",
        message: error.message,
      },
      { status: 500 },
    );
  }
}
