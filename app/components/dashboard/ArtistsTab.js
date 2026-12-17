import {
  Users,
  Play,
  BarChart3,
  Search,
  X,
  ExternalLink,
  ArrowUpDown,
  ArrowRight,
} from "lucide-react";

import { formatNumber, createSlug } from "../../lib/utils";
import ArtistAvatar from "../shared/ArtistAvatar";

export default function ArtistsTab({
  sortedArtists,
  sortBy,
  setSortBy,
  searchTerm,
  setSearchTerm,
  router,
}) {
  const sortOptions = [
    { id: "followers", label: "Most Followers" },
    { id: "plays", label: "Most Plays" },
  ];

  const openArtist = (artist) => {
    router.push(`/artists/${createSlug(artist.artist_name)}`);
  };

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* Section heading */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10">
              <Users className="h-5 w-5 text-violet-400" />
            </div>

            <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              Biggest Names in the Game
            </h2>
          </div>

          <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
            Discover the artists shaping Liberian music.
          </p>
        </div>

        {/* Sorting */}
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 shrink-0 text-slate-500" />

          <div className="flex flex-1 gap-1 rounded-xl border border-white/[0.07] bg-[#101827] p-1 sm:flex-none">
            {sortOptions.map((option) => {
              const active = sortBy === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSortBy(option.id)}
                  aria-pressed={active}
                  className={`min-h-10 flex-1 rounded-lg px-3 text-xs font-semibold transition-all sm:flex-none sm:px-4 ${
                    active
                      ? "bg-violet-500/20 text-violet-200 shadow-sm"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" />

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search artists..."
            aria-label="Search artists"
            className="h-12 w-full rounded-xl border border-white/[0.08] bg-[#101827] pl-11 pr-11 text-base text-white placeholder:text-slate-500 transition-colors focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/10 sm:text-sm"
          />

          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {searchTerm
              ? `Found ${sortedArtists.length} artist${sortedArtists.length !== 1 ? "s" : ""} matching "${searchTerm}"`
              : `${sortedArtists.length} artists in the directory`}
          </span>

          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="shrink-0 font-medium text-violet-400 hover:text-violet-300"
            >
              Clear search
            </button>
          )}
        </div>
      </section>

      {/* Artist cards */}
      {sortedArtists.length > 0 ? (
        <section className="grid grid-cols-1 gap-3 sm:gap-4">
          {sortedArtists.map((artist, index) => (
            <article
              key={artist.url || artist.artist_name || index}
              role="link"
              tabIndex={0}
              aria-label={`View ${artist.artist_name} profile`}
              onClick={() => openArtist(artist)}
              onKeyDown={(e) => {
                if (
                  e.target === e.currentTarget &&
                  (e.key === "Enter" || e.key === " ")
                ) {
                  e.preventDefault();
                  openArtist(artist);
                }
              }}
              className="group cursor-pointer rounded-2xl border border-white/[0.07] bg-[#101827] p-3.5 transition-all duration-200 hover:border-violet-500/25 hover:bg-[#131e31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 sm:p-5"
            >
              <div className="flex items-center gap-3 sm:gap-5">
                {/* Rank */}
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 text-xs font-extrabold text-white shadow-lg shadow-violet-950/20 sm:h-12 sm:w-12 sm:text-base">
                  #{index + 1}
                </div>

                {/* Avatar */}
                <ArtistAvatar
                  name={artist.artist_name}
                  imageUrl={artist.profile_image}
                  size="md"
                  className="shrink-0 transition-transform duration-300 group-hover:scale-105 sm:!h-16 sm:!w-16"
                />

                {/* Artist name and statistics */}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-bold text-white transition-colors group-hover:text-violet-300 sm:text-lg">
                    {artist.artist_name}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-400 sm:gap-x-5 sm:text-xs">
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                      <span className="font-medium text-slate-300">
                        {formatNumber(artist.followers)}
                      </span>
                      <span className="hidden sm:inline">followers</span>
                    </span>

                    <span className="flex items-center gap-1.5">
                      <Play className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span className="font-medium text-slate-300">
                        {formatNumber(artist.total_plays)}
                      </span>
                      <span className="hidden sm:inline">plays</span>
                    </span>

                    <span className="hidden items-center gap-1.5 sm:flex">
                      <BarChart3 className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                      <span className="font-medium text-slate-300">
                        {formatNumber(artist.monthly_listeners || 0)}
                      </span>
                      <span>monthly listeners</span>
                    </span>
                  </div>
                </div>

                {/* Desktop actions */}
                <div className="hidden shrink-0 items-center gap-2 sm:flex">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openArtist(artist);
                    }}
                    className="flex min-h-10 items-center gap-1.5 rounded-lg bg-violet-500/15 px-4 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/25"
                  >
                    View Profile
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <a
                    href={artist.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="flex min-h-10 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
                    aria-label={`Open ${artist.artist_name} on Audiomack`}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>

                {/* Mobile navigation indicator */}
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-600 transition-transform group-hover:translate-x-1 group-hover:text-violet-400 sm:hidden" />
              </div>

              {/* Mobile monthly listeners and actions */}
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3 sm:hidden">
                <span className="flex min-w-0 items-center gap-1.5 truncate text-[11px] text-slate-400">
                  <BarChart3 className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                  {formatNumber(artist.monthly_listeners || 0)} monthly
                  listeners
                </span>

                <a
                  href={artist.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 text-[11px] font-medium text-slate-300 transition-colors hover:bg-white/[0.08]"
                >
                  Audiomack
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </article>
          ))}
        </section>
      ) : (
        /* Empty state */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#101827]/60 px-5 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10">
            <Search className="h-6 w-6 text-violet-400" />
          </div>

          <h3 className="mt-4 text-base font-bold text-white">
            No artists found
          </h3>

          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
            We couldn&apos;t find any artists matching &quot;{searchTerm}&quot;.
            Try another search.
          </p>

          <button
            type="button"
            onClick={() => setSearchTerm("")}
            className="mt-4 min-h-10 rounded-lg bg-violet-500/15 px-4 text-xs font-semibold text-violet-300 transition-colors hover:bg-violet-500/25"
          >
            Clear search
          </button>
        </div>
      )}
    </div>
  );
}
