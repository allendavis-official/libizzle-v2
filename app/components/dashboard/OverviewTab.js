import { useMemo } from "react";
import {
  Users,
  Play,
  TrendingUp,
  Music,
  Award,
  Flame,
  Heart,
  ArrowRight,
  Headphones,
} from "lucide-react";
import { formatNumber, createSlug } from "../../lib/utils";
import TenureInsightsCard from "./TenureInsightsCard";
import ArtistAvatar from "../shared/ArtistAvatar";
import TrackCover from "../shared/TrackCover";

export default function OverviewTab({
  artists,
  tracks,
  sortedArtists,
  sortedTracks,
  growthData,
  router,
}) {
  const artistStats = useMemo(() => {
    if (artists.length === 0) {
      return {
        totalArtists: 0,
        totalFollowers: "0",
        totalPlays: "0",
        totalMonthlyListeners: "0",
      };
    }

    const totalFollowers = artists.reduce(
      (sum, artist) => sum + parseInt(artist.followers || 0),
      0,
    );

    const totalPlays = artists.reduce(
      (sum, artist) => sum + parseInt(artist.total_plays || 0),
      0,
    );

    const totalMonthlyListeners = artists.reduce(
      (sum, artist) => sum + parseInt(artist.monthly_listeners || 0),
      0,
    );

    return {
      totalArtists: artists.length,
      totalFollowers: formatNumber(totalFollowers),
      totalPlays: formatNumber(totalPlays),
      totalMonthlyListeners: formatNumber(totalMonthlyListeners),
    };
  }, [artists]);

  const trackStats = useMemo(() => {
    if (tracks.length === 0) {
      return {
        totalTracks: 0,
        totalPlays: "0",
        avgEngagement: "0",
      };
    }

    const totalPlays = tracks.reduce((sum, track) => {
      const plays = parseInt(track.plays);
      return sum + (isNaN(plays) ? 0 : plays);
    }, 0);

    const avgEngagement =
      tracks.reduce((sum, track) => {
        const engagement = parseFloat(track.engagement_rate);
        return sum + (isNaN(engagement) ? 0 : engagement);
      }, 0) / tracks.length;

    return {
      totalTracks: tracks.length,
      totalPlays: formatNumber(totalPlays),
      avgEngagement: avgEngagement.toFixed(2),
    };
  }, [tracks]);

  const topArtist = sortedArtists[0];

  const hottestTrack =
    growthData.hasGrowthData && growthData.tracks.length > 0
      ? [...growthData.tracks].sort(
          (a, b) =>
            parseFloat(b.hotness_score || 0) - parseFloat(a.hotness_score || 0),
        )[0]
      : sortedTracks[0];

  const hottestTrackDetails =
    sortedTracks.find(
      (track) =>
        (hottestTrack?.track_url &&
          track.track_url === hottestTrack.track_url) ||
        (track.track_title && track.track_title === hottestTrack?.track_title),
    ) || hottestTrack;

  const mostEngagingTrack = sortedTracks.reduce((prev, curr) => {
    if (!prev) return curr;

    return parseFloat(curr.engagement_rate) > parseFloat(prev.engagement_rate)
      ? curr
      : prev;
  }, null);

  const statCards = [
    {
      label: "Total Artists",
      value: artistStats.totalArtists,
      icon: Users,
      color: "text-blue-400",
      iconBg: "bg-blue-500/10",
      border: "border-blue-500/15",
      glow: "from-blue-500/[0.08]",
    },
    {
      label: "Followers",
      value: artistStats.totalFollowers,
      icon: TrendingUp,
      color: "text-emerald-400",
      iconBg: "bg-emerald-500/10",
      border: "border-emerald-500/15",
      glow: "from-emerald-500/[0.08]",
    },
    {
      label: "Total Tracks",
      value: trackStats.totalTracks,
      icon: Music,
      color: "text-violet-400",
      iconBg: "bg-violet-500/10",
      border: "border-violet-500/20",
      glow: "from-violet-500/[0.10]",
    },
    {
      label: "Track Plays",
      value: trackStats.totalPlays,
      icon: Play,
      color: "text-amber-400",
      iconBg: "bg-amber-500/10",
      border: "border-amber-500/15",
      glow: "from-amber-500/[0.08]",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Welcome / Section Intro */}
      <section className="relative overflow-hidden rounded-2xl border border-violet-500/15 bg-gradient-to-br from-violet-600/15 via-[#111b30] to-blue-600/10 p-4 sm:p-6">
        <div className="absolute -right-12 -top-16 h-44 w-44 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 right-24 h-36 w-36 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/15">
            <Headphones className="h-5 w-5 text-violet-300" />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">
              Your music dashboard
            </p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-white sm:text-xl">
              The pulse of Liberian music.
            </h2>
          </div>
        </div>

        <p className="relative mt-3 max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm">
          Discover the artists making waves, explore the hottest tracks, and
          follow the numbers shaping the Liberian music scene.
        </p>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">
              At a glance
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
              Your music scene in numbers
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {statCards.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className={`dashboard-card relative overflow-hidden rounded-xl border ${stat.border} bg-gradient-to-br ${stat.glow} to-[#111827] p-3.5 sm:p-5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-medium text-slate-400 sm:text-xs">
                    {stat.label}
                  </p>

                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${stat.iconBg}`}
                  >
                    <Icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                </div>

                <p className="mt-3 truncate text-2xl font-extrabold tracking-tight text-white sm:mt-4 sm:text-3xl">
                  {stat.value}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Artist Insights */}
      <TenureInsightsCard artists={artists} tracks={tracks} router={router} />

      {/* Featured Highlights */}
      <section>
        <div className="mb-3">
          <h2 className="text-sm font-bold text-white sm:text-base">
            What&apos;s happening
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
            The names and sounds getting attention
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          {topArtist && (
            <button
              type="button"
              onClick={() =>
                router.push(`/artists/${createSlug(topArtist.artist_name)}`)
              }
              className="group dashboard-card min-w-0 rounded-xl border border-amber-500/15 bg-gradient-to-br from-amber-500/[0.10] to-[#111827] p-4 text-left transition-all duration-200 hover:border-amber-400/30 hover:bg-amber-500/[0.08] active:scale-[0.99] sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
                    <Award className="h-5 w-5 text-amber-400" />
                  </div>
                  <span className="truncate text-xs font-semibold text-amber-300">
                    Biggest Name Right Now
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-amber-300" />
              </div>

              <div className="mt-4 flex items-center gap-3">
                <ArtistAvatar
                  name={topArtist.artist_name}
                  imageUrl={topArtist.profile_image}
                  size="md"
                />

                <div className="min-w-0">
                  <p className="truncate text-lg font-bold text-white sm:text-xl">
                    {topArtist.artist_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatNumber(topArtist.followers)} followers
                  </p>
                </div>
              </div>
            </button>
          )}

          {hottestTrack && (
            <button
              type="button"
              onClick={() =>
                router.push(`/tracks/${createSlug(hottestTrack.track_title)}`)
              }
              className="group dashboard-card min-w-0 rounded-xl border border-orange-500/15 bg-gradient-to-br from-orange-500/[0.10] to-[#111827] p-4 text-left transition-all duration-200 hover:border-orange-400/30 hover:bg-orange-500/[0.08] active:scale-[0.99] sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-500/10">
                    <Flame className="h-5 w-5 text-orange-400" />
                  </div>
                  <span className="truncate text-xs font-semibold text-orange-300">
                    Vibe of the Moment
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-orange-300" />
              </div>

              <div className="mt-4 flex min-w-0 items-center gap-3">
                <TrackCover
                  title={hottestTrack.track_title || "Unknown Track"}
                  artist={hottestTrackDetails?.artist_name || ""}
                  imageUrl={hottestTrackDetails?.album_art}
                  size="md"
                  className="shrink-0"
                />

                <div className="min-w-0">
                  <p className="truncate text-lg font-bold text-white sm:text-xl">
                    {hottestTrack.track_title}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-400">
                    {hottestTrackDetails?.artist_name || "Unknown Artist"}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {growthData.hasGrowthData && hottestTrack.plays_velocity
                      ? `+${formatNumber(hottestTrack.plays_velocity)} plays/day`
                      : `${formatNumber(hottestTrack.plays)} plays`}
                  </p>
                </div>
              </div>
            </button>
          )}

          {mostEngagingTrack && (
            <button
              type="button"
              onClick={() =>
                router.push(
                  `/tracks/${createSlug(mostEngagingTrack.track_title)}`,
                )
              }
              className="group dashboard-card min-w-0 rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-500/[0.12] to-[#111827] p-4 text-left transition-all duration-200 hover:border-violet-400/35 hover:bg-violet-500/[0.08] active:scale-[0.99] sm:col-span-2 lg:col-span-1 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10">
                    <Heart className="h-5 w-5 text-violet-400" />
                  </div>
                  <span className="truncate text-xs font-semibold text-violet-300">
                    Got the Streets Talking
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-violet-300" />
              </div>

              <div className="mt-4 flex min-w-0 items-center gap-3">
                <TrackCover
                  title={mostEngagingTrack.track_title || "Unknown Track"}
                  artist={mostEngagingTrack.artist_name || ""}
                  imageUrl={mostEngagingTrack.album_art}
                  size="md"
                  className="shrink-0"
                />

                <div className="min-w-0">
                  <p className="truncate text-lg font-bold text-white sm:text-xl">
                    {mostEngagingTrack.track_title}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-400">
                    {mostEngagingTrack.artist_name || "Unknown Artist"}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {mostEngagingTrack.engagement_rate}% engagement
                  </p>
                </div>
              </div>
            </button>
          )}
        </div>
      </section>

      {/* Top Artists and Tracks */}
      <section>
        <div className="mb-3">
          <h2 className="text-sm font-bold text-white sm:text-base">
            The charts
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
            The artists and tracks leading the numbers
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Top Artists */}
          <div className="dashboard-card rounded-xl border border-white/[0.07] bg-[#101827] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10">
                  <Users className="h-4 w-4 text-violet-400" />
                </div>
                <h3 className="text-sm font-bold text-white sm:text-base">
                  Top 5 Artists
                </h3>
              </div>

              <button
                type="button"
                onClick={() => router.push("/?tab=artists")}
                className="flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-violet-400 transition-colors hover:bg-violet-500/10 hover:text-violet-300"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              {sortedArtists.slice(0, 5).map((artist, index) => (
                <button
                  type="button"
                  key={artist.artist_name || index}
                  onClick={() =>
                    router.push(`/artists/${createSlug(artist.artist_name)}`)
                  }
                  className="group flex min-h-[58px] w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.04] active:bg-white/[0.07]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-xs font-bold text-violet-300">
                      {index + 1}
                    </span>

                    <ArtistAvatar
                      name={artist.artist_name}
                      imageUrl={artist.profile_image}
                      size="md"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-200 transition-colors group-hover:text-white">
                        {artist.artist_name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {formatNumber(artist.followers)} followers
                      </p>
                    </div>
                  </div>

                  <TrendingUp className="h-4 w-4 shrink-0 text-emerald-400/70" />
                </button>
              ))}

              {sortedArtists.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-500">
                  No artists available.
                </p>
              )}
            </div>
          </div>

          {/* Top Tracks */}
          <div className="dashboard-card rounded-xl border border-white/[0.07] bg-[#101827] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10">
                  <Music className="h-4 w-4 text-orange-400" />
                </div>
                <h3 className="text-sm font-bold text-white sm:text-base">
                  Top 5 Tracks
                </h3>
              </div>

              <button
                type="button"
                onClick={() => router.push("/?tab=tracks")}
                className="flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-violet-400 transition-colors hover:bg-violet-500/10 hover:text-violet-300"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              {sortedTracks.slice(0, 5).map((track, index) => (
                <button
                  type="button"
                  key={`${track.track_title || "track"}-${index}`}
                  onClick={() =>
                    router.push(`/tracks/${createSlug(track.track_title)}`)
                  }
                  className="group flex min-h-[58px] w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.04] active:bg-white/[0.07]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-xs font-bold text-orange-300">
                      {index + 1}
                    </span>

                    <TrackCover
                      title={track.track_title || "Unknown Track"}
                      artist={track.artist_name || ""}
                      imageUrl={track.album_art}
                      size="sm"
                      className="shrink-0"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-200 transition-colors group-hover:text-white">
                        {track.track_title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {track.artist_name || "Unknown Artist"}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {formatNumber(track.plays)} plays
                      </p>
                    </div>
                  </div>

                  <Flame className="h-4 w-4 shrink-0 text-orange-400/70" />
                </button>
              ))}

              {sortedTracks.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-500">
                  No tracks available.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
