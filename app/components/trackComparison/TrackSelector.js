import React from "react";
import { X, Search, Music, Plus, Check } from "lucide-react";
import { formatNumber } from "../../lib/trackComparisonUtils";

// --------------------------------------------------
// Track Artwork
// --------------------------------------------------

const TrackArtwork = ({ track, size = "h-12 w-12" }) => (
  <div
    className={`${size} relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-violet-500/20 to-blue-500/20`}
  >
    <Music className="h-5 w-5 text-violet-300" />

    {track?.album_art && (
      <img
        src={track.album_art}
        alt={`${track.track_title || "Track"} cover`}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
    )}
  </div>
);

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function TrackSelector({
  selectedTracks,
  setSelectedTracks,
  searchTerm,
  setSearchTerm,
  filteredTracks,
  maxTracks = 3,
}) {
  const addTrack = (track) => {
    if (
      selectedTracks.length < maxTracks &&
      !selectedTracks.find((t) => t.track_url === track.track_url)
    ) {
      setSelectedTracks((current) => [...current, track]);
      setSearchTerm("");
    }
  };

  const removeTrack = (trackUrl) => {
    setSelectedTracks((current) =>
      current.filter((t) => t.track_url !== trackUrl),
    );
  };

  const isTrackSelected = (trackUrl) =>
    selectedTracks.some((track) => track.track_url === trackUrl);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827] shadow-lg shadow-black/10">
      {/* Header */}
      <div className="border-b border-white/[0.06] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
              <Music className="h-5 w-5" />
            </div>

            <div>
              <h3 className="font-semibold text-white">
                Select Tracks to Compare
              </h3>

              <p className="mt-0.5 text-xs text-gray-500">
                Choose up to {maxTracks} tracks for a head-to-head analysis.
              </p>
            </div>
          </div>

          <div className="flex w-fit items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-300">
            <Music className="h-3.5 w-3.5" />
            {selectedTracks.length}/{maxTracks} selected
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              selectedTracks.length >= maxTracks
                ? "Maximum number of tracks selected"
                : "Search tracks by title or artist..."
            }
            disabled={selectedTracks.length >= maxTracks}
            className="w-full rounded-xl border border-white/[0.08] bg-[#080d19] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* Search Results */}
        {searchTerm && selectedTracks.length < maxTracks && (
          <div className="mt-3 overflow-hidden rounded-xl border border-white/[0.08] bg-[#151f32]">
            {filteredTracks.length > 0 ? (
              <>
                <div className="border-b border-white/[0.05] px-4 py-2.5">
                  <p className="text-xs font-medium text-gray-500">
                    SEARCH RESULTS
                  </p>
                </div>

                <div className="max-h-80 overflow-y-auto">
                  {filteredTracks.slice(0, 8).map((track) => {
                    const isSelected = isTrackSelected(track.track_url);

                    return (
                      <button
                        key={track.track_url}
                        type="button"
                        onClick={() => addTrack(track)}
                        disabled={isSelected}
                        className="flex w-full items-center justify-between gap-3 border-b border-white/[0.05] px-3 py-3 text-left transition last:border-0 hover:bg-violet-500/[0.06] disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <TrackArtwork track={track} size="h-12 w-12" />

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">
                              {track.track_title}
                            </p>

                            <p className="mt-1 truncate text-xs text-gray-500">
                              {track.artist_name}
                            </p>

                            <p className="mt-1 text-[11px] text-gray-400">
                              {formatNumber(track.plays)} plays
                            </p>
                          </div>
                        </div>

                        {isSelected ? (
                          <span className="flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-medium text-emerald-400">
                            <Check className="h-3 w-3" />
                            Selected
                          </span>
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400 transition hover:bg-violet-500/20">
                            <Plus className="h-4 w-4" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="px-4 py-6 text-center">
                <Search className="mx-auto mb-2 h-6 w-6 text-gray-600" />

                <p className="text-sm text-gray-400">
                  No tracks found matching &quot;{searchTerm}&quot;
                </p>

                <p className="mt-1 text-xs text-gray-600">
                  Try another track title or artist name.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Selected Tracks */}
        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Selected Tracks
            </h4>

            {selectedTracks.length > 0 && (
              <span className="text-xs text-gray-500">
                {selectedTracks.length} of {maxTracks}
              </span>
            )}
          </div>

          {selectedTracks.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {selectedTracks.map((track, index) => (
                <div
                  key={track.track_url}
                  className="group flex min-w-0 items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-500/[0.06] p-3 transition hover:border-violet-500/40 hover:bg-violet-500/[0.09]"
                >
                  <div className="relative">
                    <TrackArtwork track={track} size="h-14 w-14" />

                    <span className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-md border border-[#101827] bg-violet-500 text-[10px] font-bold text-white">
                      {index + 1}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {track.track_title}
                    </p>

                    <p className="mt-1 truncate text-xs text-gray-400">
                      {track.artist_name}
                    </p>

                    <p className="mt-1 text-[11px] text-gray-500">
                      {formatNumber(track.plays)} plays
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeTrack(track.track_url)}
                    aria-label={`Remove ${track.track_title}`}
                    title="Remove track"
                    className="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-red-500/10 hover:text-red-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/[0.1] px-4 py-7 text-center">
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04]">
                <Music className="h-5 w-5 text-gray-500" />
              </div>

              <p className="text-sm text-gray-400">No tracks selected yet.</p>

              <p className="mt-1 text-xs text-gray-600">
                Search and select tracks above to start your comparison.
              </p>
            </div>
          )}
        </div>

        {/* Selection Guidance */}
        {selectedTracks.length > 0 && selectedTracks.length < maxTracks && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-blue-500/10 bg-blue-500/[0.05] px-3 py-2.5">
            <Plus className="h-4 w-4 shrink-0 text-blue-400" />

            <p className="text-xs text-gray-400">
              You can add {maxTracks - selectedTracks.length} more{" "}
              {maxTracks - selectedTracks.length === 1 ? "track" : "tracks"}.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
