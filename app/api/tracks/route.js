import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    let allTracks = [];
    let from = 0;
    const pageSize = 1000;

    while (true) {
      const { data, error } = await supabase
        .from("tracks")
        .select("*")
        .order("plays", { ascending: false, nullsFirst: false })
        .range(from, from + pageSize - 1);

      if (error) {
        throw error;
      }

      allTracks = allTracks.concat(data || []);

      if (!data || data.length < pageSize) {
        break;
      }

      from += pageSize;
    }

    const tracks = allTracks.map((track) => {
      const plays = Number(track.plays) || 0;
      const likes = Number(track.likes) || 0;
      const reposts = Number(track.reposts) || 0;
      const playlistAdds = Number(track.playlist_adds) || 0;

      const engagementRate =
        plays > 0 ? ((likes + reposts + playlistAdds) / plays) * 100 : 0;

      return {
        ...track,
        timestamp: track.last_scraped_at || track.last_seen_at,
        engagement_rate: engagementRate,
      };
    });

    const lastUpdated = tracks.reduce((latest, track) => {
      const timestamp = track.last_scraped_at || track.last_seen_at;

      if (!timestamp) return latest;

      if (!latest || new Date(timestamp) > new Date(latest)) {
        return timestamp;
      }

      return latest;
    }, null);

    return NextResponse.json({
      tracks,
      filename: null,
      lastUpdated,
      source: "supabase",
      totalTracks: tracks.length,
    });
  } catch (error) {
    console.error("Tracks API error:", error);

    return NextResponse.json(
      { error: "Failed to load track data." },
      { status: 500 },
    );
  }
}
