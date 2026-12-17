import {
  Music,
  Play,
  Heart,
  TrendingUp,
  Search,
  X,
  ListMusic,
  CalendarDays,
  ArrowUpRight,
} from "lucide-react";

import { formatNumber, calculateTrackStats, createSlug } from "../../lib/utils";
import TrackCover from "../shared/TrackCover";

export default function TracksTab({
  sortedTracks,
  totalTracks,
  trackSortBy,
  setTrackSortBy,
  trackFilterBy,
  setTrackFilterBy,
  searchTerm,
  setSearchTerm,
  router,
}) {
  const stats = calculateTrackStats(sortedTracks);

  const sortOptions = [
    { value: "plays", label: "Most Plays" },
    { value: "likes", label: "Most Likes" },
    { value: "engagement", label: "Engagement" },
    { value: "playlist_adds", label: "Playlists" },
    { value: "recent", label: "Newest" },
  ];

  const filterOptions = [
    { value: "all", label: "All Tracks" },
    { value: "topPerformers", label: "Top Performers" },
    { value: "highEngagement", label: "High Engagement" },
    { value: "recent", label: "Recent Releases" },
    { value: "viral", label: "Viral Potential" },
  ];

  const clearFilters = () => {
    setTrackSortBy("plays");
    setTrackFilterBy("all");
    setSearchTerm("");
  };

  if (totalTracks === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#101827] p-8 text-center sm:p-12">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10">
          <Music className="h-8 w-8 text-violet-300" />
        </div>

        <h3 className="text-xl font-bold text-white">No Track Data Yet</h3>

        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
          Track-level analytics will appear here once the enhanced scraper has
          collected the data.
        </p>

        <code className="mt-5 inline-block break-all rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-xs text-violet-300 sm:text-sm">
          python audiomack_scraper_v5.py
        </code>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Page Heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10">
              <Music className="h-4 w-4 text-violet-300" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
              Music Library
            </span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Tracks
          </h2>

          <p className="mt-1.5 text-sm text-slate-400">
            Explore track performance across Liberia&apos;s music scene.
          </p>
        </div>

        <div className="flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
          <ListMusic className="h-4 w-4 text-violet-300" />
          <span className="text-sm font-semibold text-white">
            {formatNumber(totalTracks)}
          </span>
          <span className="text-xs text-slate-400">Total Tracks</span>
        </div>
      </section>

      {/* Search and Filter */}
      <section className="rounded-2xl border border-white/10 bg-[#101827] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search tracks or artists..."
              className="w-full rounded-xl border border-white/10 bg-[#080d19] py-3 pl-10 pr-10 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/10"
            />

            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 sm:w-auto">
            <span className="shrink-0 text-xs font-medium text-slate-400">
              Filter
            </span>

            <select
              value={trackFilterBy}
              onChange={(e) => setTrackFilterBy(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#080d19] px-3 py-3 text-sm text-slate-200 outline-none transition focus:border-violet-400/60 sm:flex-initial"
            >
              {filterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sorting */}
        <div className="mt-4 border-t border-white/[0.06] pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium text-slate-500">
                Sort by
              </span>

              {sortOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTrackSortBy(option.value)}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                    trackSortBy === option.value
                      ? "border border-violet-400/30 bg-violet-500/15 text-violet-200"
                      : "border border-white/[0.06] bg-white/[0.03] text-slate-400 hover:border-white/15 hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {(trackSortBy !== "plays" ||
              trackFilterBy !== "all" ||
              searchTerm) && (
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1.5 self-start text-xs font-medium text-slate-400 transition hover:text-violet-300 sm:self-auto"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Empty Search Results */}
      {sortedTracks.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#101827] px-5 py-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
            <Music className="h-7 w-7 text-slate-500" />
          </div>

          <h3 className="font-semibold text-white">No Matching Tracks</h3>

          <p className="mt-2 text-sm text-slate-400">
            Try adjusting your search or filters.
          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-200 transition hover:bg-violet-500/20"
          >
            View All Tracks
          </button>
        </div>
      ) : (
        <>
          {/* Results Summary */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">
                Track Performance
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Showing {formatNumber(sortedTracks.length)} of{" "}
                {formatNumber(totalTracks)} tracks
              </p>
            </div>

            <span className="rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-300">
              Analytics
            </span>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/[0.07] bg-[#101827] p-4">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10">
                <Music className="h-4 w-4 text-violet-300" />
              </div>
              <p className="text-xs text-slate-500">Showing</p>
              <p className="mt-1 text-xl font-bold text-white">
                {formatNumber(sortedTracks.length)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Tracks</p>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-[#101827] p-4">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10">
                <Play className="h-4 w-4 text-blue-300" />
              </div>
              <p className="text-xs text-slate-500">Total Plays</p>
              <p className="mt-1 text-xl font-bold text-white">
                {formatNumber(stats.totalPlays)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Combined streams
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-[#101827] p-4">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10">
                <TrendingUp className="h-4 w-4 text-cyan-300" />
              </div>
              <p className="text-xs text-slate-500">Average Plays</p>
              <p className="mt-1 text-xl font-bold text-white">
                {formatNumber(stats.avgPlays)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Per track</p>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-[#101827] p-4">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-green-500/10">
                <Heart className="h-4 w-4 text-green-300" />
              </div>
              <p className="text-xs text-slate-500">Avg. Engagement</p>
              <p className="mt-1 text-xl font-bold text-white">
                {stats.avgEngagement}%
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Engagement rate</p>
            </div>
          </div>

          {/* Track Cards */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
            {sortedTracks.map((track, index) => {
              const isHighEngagement =
                parseFloat(track.engagement_rate || 0) > 5;

              const isViral =
                track.playlist_adds && parseInt(track.playlist_adds || 0) > 100;

              let isNew = false;

              if (track.release_date && track.release_date !== "N/A") {
                try {
                  const releaseDate = new Date(track.release_date);
                  const thirtyDaysAgo = new Date();
                  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

                  isNew =
                    !isNaN(releaseDate.getTime()) &&
                    releaseDate >= thirtyDaysAgo;
                } catch {
                  isNew = false;
                }
              }

              return (
                <article
                  key={`${track.track_title}-${track.artist_name}-${index}`}
                  className="group rounded-2xl border border-white/[0.08] bg-[#101827] p-4 transition duration-200 hover:border-violet-400/30 hover:bg-[#131e30] sm:p-5"
                >
                  <div className="flex items-center gap-3">
                    {/* Ranking */}
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-blue-500/10 text-xs font-bold text-violet-200">
                      #{index + 1}
                    </div>

                    {/* Album Artwork */}
                    <TrackCover
                      title={track.track_title || "Unknown Track"}
                      artist={track.artist_name || "Unknown Artist"}
                      imageUrl={track.album_art}
                      size="md"
                      className="shrink-0"
                    />

                    {/* Track Information */}
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/tracks/${createSlug(track.track_title)}`,
                          )
                        }
                        className="block max-w-full truncate text-left text-sm font-bold text-white transition hover:text-violet-300 sm:text-base"
                      >
                        {track.track_title}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/artists/${createSlug(track.artist_name)}`,
                          )
                        }
                        className="mt-1 block max-w-full truncate text-left text-xs text-slate-400 transition hover:text-blue-300"
                      >
                        {track.artist_name}
                      </button>
                    </div>

                    <div className="shrink-0 rounded-lg bg-white/[0.04] p-2 text-slate-500 transition group-hover:text-violet-300">
                      <ArrowUpRight className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Track Metrics */}
                  <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Play className="h-3.5 w-3.5" />
                        <span className="text-[11px]">Plays</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {formatNumber(track.plays)}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Heart className="h-3.5 w-3.5" />
                        <span className="text-[11px]">Likes</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {formatNumber(track.likes)}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <ListMusic className="h-3.5 w-3.5" />
                        <span className="text-[11px]">Playlists</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {track.playlist_adds && track.playlist_adds !== "N/A"
                          ? formatNumber(track.playlist_adds)
                          : "—"}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <TrendingUp className="h-3.5 w-3.5" />
                        <span className="text-[11px]">Engagement</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-green-400">
                        {track.engagement_rate}%
                      </p>
                    </div>
                  </div>

                  {/* Performance Badges */}
                  {(isHighEngagement || isViral || isNew) && (
                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-3">
                      {isHighEngagement && (
                        <span className="rounded-md border border-green-400/15 bg-green-500/10 px-2 py-1 text-[10px] font-medium text-green-300">
                          High Engagement
                        </span>
                      )}

                      {isViral && (
                        <span className="rounded-md border border-blue-400/15 bg-blue-500/10 px-2 py-1 text-[10px] font-medium text-blue-300">
                          Viral Potential
                        </span>
                      )}

                      {isNew && (
                        <span className="rounded-md border border-violet-400/15 bg-violet-500/10 px-2 py-1 text-[10px] font-medium text-violet-300">
                          <CalendarDays className="mr-1 inline h-3 w-3" />
                          New Release
                        </span>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        router.push(`/tracks/${createSlug(track.track_title)}`)
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3 py-2.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20"
                    >
                      View Details
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>

                    <a
                      href={track.track_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-blue-400/20 hover:bg-blue-500/10 hover:text-blue-200"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Listen
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
