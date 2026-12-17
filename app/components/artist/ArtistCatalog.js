"use client";

import {
  Play,
  Heart,
  Music,
  Calendar,
  ExternalLink,
  TrendingUp,
  Disc3,
  ListMusic,
} from "lucide-react";
import { formatNumber, createSlug } from "../../lib/utils";

export default function ArtistCatalog({
  sortedTracks,
  totalTracks,
  trackSortBy,
  setTrackSortBy,
  trackView,
  setTrackView,
  insights,
  router,
}) {
  const getNumericValue = (value) => {
    const number = Number(String(value ?? 0).replace(/,/g, ""));
    return Number.isFinite(number) ? number : 0;
  };

  const displayedTotalPlays = sortedTracks.reduce(
    (sum, track) => sum + getNumericValue(track.plays),
    0,
  );

  const displayedAvgPlays =
    sortedTracks.length > 0
      ? Math.round(displayedTotalPlays / sortedTracks.length)
      : 0;

  const displayedAvgEngagement =
    sortedTracks.length > 0
      ? (
          sortedTracks.reduce(
            (sum, track) => sum + getNumericValue(track.engagement_rate),
            0,
          ) / sortedTracks.length
        ).toFixed(2)
      : "0.00";

  const sortOptions = [
    { value: "plays", label: "Plays" },
    { value: "likes", label: "Likes" },
    { value: "engagement", label: "Engagement" },
    { value: "playlist_adds", label: "Playlists" },
    { value: "recent", label: "Newest" },
    { value: "oldest", label: "Oldest" },
    { value: "title", label: "A–Z" },
  ];

  const viewOptions = [
    { value: "all", label: "All Tracks" },
    { value: "topPerformers", label: "Top Performers" },
    { value: "underperforming", label: "Needs Attention" },
    { value: "recent", label: "Recent Releases" },
  ];

  const getReleaseAge = (releaseDate) => {
    if (!releaseDate || releaseDate === "N/A") return null;

    const release = new Date(releaseDate);
    if (Number.isNaN(release.getTime())) return releaseDate;

    const diffDays = Math.max(
      0,
      Math.ceil((Date.now() - release.getTime()) / 86400000),
    );

    const diffMonths = Math.floor(diffDays / 30);
    const diffYears = Math.floor(diffMonths / 12);

    if (diffYears > 0) return `${diffYears}y ago`;
    if (diffMonths > 0) return `${diffMonths}mo ago`;
    if (diffDays > 7) return `${Math.floor(diffDays / 7)}w ago`;
    return diffDays <= 1 ? "Today" : `${diffDays}d ago`;
  };

  const openTrack = (track) => {
    const trackSlug = createSlug(track.track_title);
    router.push(`/tracks/${trackSlug}`);
  };

  return (
    <section className="dashboard-card overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827]/90 p-4 shadow-xl shadow-black/10 sm:p-6">
      {/* Catalog heading */}
      <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10">
              <Disc3 className="h-5 w-5 text-violet-400" />
            </div>

            <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              Music Catalog
            </h2>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Explore and compare this artist&apos;s releases
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="artist-track-view"
            className="shrink-0 text-xs font-medium text-slate-400"
          >
            View
          </label>

          <select
            id="artist-track-view"
            value={trackView}
            onChange={(e) => setTrackView(e.target.value)}
            className="min-h-10 min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0b1220] px-3 text-xs font-medium text-slate-200 outline-none transition-colors focus:border-violet-400/50 sm:flex-initial sm:text-sm"
          >
            {viewOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sorting controls */}
      <div className="mb-5">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Sort catalog
        </p>

        <div className="flex gap-2 overflow-x-auto pb-2">
          {sortOptions.map((option) => {
            const active = trackSortBy === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setTrackSortBy(option.value)}
                className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "border-violet-400/30 bg-violet-500/15 text-violet-200 shadow-sm shadow-violet-950/20"
                    : "border-white/[0.07] bg-white/[0.025] text-slate-400 hover:border-white/15 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {sortedTracks.length === 0 ? (
        /* Empty state */
        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10">
            <ListMusic className="h-7 w-7 text-violet-400" />
          </div>

          <h3 className="text-sm font-semibold text-white">No tracks found</h3>

          <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
            {trackView === "recent"
              ? "No tracks released in the last 6 months."
              : trackView === "topPerformers"
                ? "No top performers found for this artist."
                : trackView === "underperforming"
                  ? "No underperforming tracks found."
                  : "There are no tracks available to display."}
          </p>

          <button
            type="button"
            onClick={() => {
              setTrackView("all");
              setTrackSortBy("plays");
            }}
            className="mt-5 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-xs font-semibold text-violet-300 transition-colors hover:bg-violet-500/20"
          >
            View All Tracks
          </button>
        </div>
      ) : (
        <>
          {/* Catalog summary */}
          <div className="mb-5 grid grid-cols-2 gap-2 sm:mb-6 sm:grid-cols-4 sm:gap-3">
            {[
              {
                label: "Showing",
                value: formatNumber(sortedTracks.length),
                icon: Music,
                color: "text-blue-400",
                bg: "bg-blue-500/10",
              },
              {
                label: "Total Plays",
                value: formatNumber(displayedTotalPlays),
                icon: Play,
                color: "text-violet-400",
                bg: "bg-violet-500/10",
              },
              {
                label: "Average Plays",
                value: formatNumber(displayedAvgPlays),
                icon: TrendingUp,
                color: "text-cyan-400",
                bg: "bg-cyan-500/10",
              },
              {
                label: "Avg. Engagement",
                value: `${displayedAvgEngagement}%`,
                icon: Heart,
                color: "text-emerald-400",
                bg: "bg-emerald-500/10",
              },
            ].map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="min-w-0 rounded-xl border border-white/[0.06] bg-[#0b1220]/75 p-3 sm:p-4"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${stat.bg}`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${stat.color}`} />
                    </div>

                    <p className="truncate text-[10px] font-medium text-slate-500 sm:text-xs">
                      {stat.label}
                    </p>
                  </div>

                  <p className="mt-3 truncate text-lg font-bold tracking-tight text-white sm:text-xl">
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Track list heading */}
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-300">Tracks</p>

            <p className="text-[10px] text-slate-500">
              {sortedTracks.length} of {totalTracks} releases
            </p>
          </div>

          {/* Track list */}
          <div className="space-y-2">
            {sortedTracks.map((track, index) => {
              const plays = getNumericValue(track.plays);

              const isTopPerformer =
                insights && plays > insights.avgTrackPlays * 1.5;

              const isUnderperforming =
                insights && plays < insights.avgTrackPlays * 0.5;

              const albumArt = track.album_art && track.album_art !== "N/A";

              const releaseAge = getReleaseAge(track.release_date);

              return (
                <button
                  key={track.track_url || `${track.track_title}-${index}`}
                  type="button"
                  onClick={() => openTrack(track)}
                  className="group w-full min-w-0 rounded-xl border border-white/[0.05] bg-white/[0.025] p-3 text-left transition-all hover:border-violet-400/20 hover:bg-white/[0.055] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60 sm:p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {/* Track artwork */}
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-violet-600/40 to-blue-600/30 sm:h-14 sm:w-14">
                      {albumArt ? (
                        <img
                          src={track.album_art}
                          alt={`${track.track_title} artwork`}
                          loading="lazy"
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Music className="h-5 w-5 text-white/70" />
                        </div>
                      )}

                      <span className="absolute bottom-0 right-0 rounded-tl-md bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        #{index + 1}
                      </span>
                    </div>

                    {/* Track information */}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-slate-100 transition-colors group-hover:text-violet-200 sm:text-[15px]">
                        {track.track_title}
                      </h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 sm:text-xs">
                        <span className="flex items-center gap-1">
                          <Play className="h-3 w-3" />
                          {formatNumber(track.plays)}
                        </span>

                        <span className="flex items-center gap-1">
                          <Heart className="h-3 w-3" />
                          {formatNumber(track.likes)}
                        </span>

                        <span className="flex items-center gap-1 text-emerald-400">
                          <TrendingUp className="h-3 w-3" />
                          {track.engagement_rate || "0"}%
                        </span>

                        {track.playlist_adds &&
                          track.playlist_adds !== "N/A" && (
                            <span className="hidden items-center gap-1 sm:flex">
                              <Music className="h-3 w-3" />
                              {formatNumber(track.playlist_adds)}
                            </span>
                          )}

                        {releaseAge && (
                          <span className="hidden items-center gap-1 md:flex">
                            <Calendar className="h-3 w-3" />
                            {releaseAge}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Performance labels and arrow */}
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="hidden flex-wrap justify-end gap-1.5 sm:flex">
                        {isTopPerformer && (
                          <span className="rounded-full border border-emerald-500/15 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-400">
                            Top Hit
                          </span>
                        )}

                        {isUnderperforming && (
                          <span className="rounded-full border border-orange-500/15 bg-orange-500/10 px-2.5 py-1 text-[10px] font-semibold text-orange-400">
                            Boost
                          </span>
                        )}
                      </div>

                      <ExternalLink className="h-4 w-4 text-slate-600 transition-colors group-hover:text-violet-400" />
                    </div>
                  </div>

                  {/* Mobile performance labels */}
                  {(isTopPerformer || isUnderperforming) && (
                    <div className="mt-2 flex gap-1.5 pl-[60px] sm:hidden">
                      {isTopPerformer && (
                        <span className="rounded-full border border-emerald-500/15 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-semibold text-emerald-400">
                          Top Hit
                        </span>
                      )}

                      {isUnderperforming && (
                        <span className="rounded-full border border-orange-500/15 bg-orange-500/10 px-2 py-0.5 text-[9px] font-semibold text-orange-400">
                          Boost
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
