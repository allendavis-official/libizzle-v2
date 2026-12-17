import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("artists")
      .select("*")
      .order("followers", { ascending: false, nullsFirst: false });

    if (error) {
      throw error;
    }

    const artists = (data || []).map((artist) => ({
      ...artist,
      url: artist.audiomack_url,
    }));

    const lastUpdated = artists.reduce((latest, artist) => {
      const timestamp = artist.last_scraped_at || artist.updated_at;

      if (!timestamp) return latest;

      if (!latest || new Date(timestamp) > new Date(latest)) {
        return timestamp;
      }

      return latest;
    }, null);

    return NextResponse.json({
      data: artists,
      lastUpdated,
      source: "supabase",
      totalArtists: artists.length,
    });
  } catch (error) {
    console.error("Artist API error:", error);

    return NextResponse.json(
      { error: "Failed to load artist data." },
      { status: 500 },
    );
  }
}
