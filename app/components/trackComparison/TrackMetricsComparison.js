import React from "react";
import {
  Play,
  Heart,
  Share2,
  Music,
  TrendingUp,
  Crown,
  Disc3,
  Users,
} from "lucide-react";

import { formatNumber, getTrackWinner } from "../../lib/trackComparisonUtils";

// --------------------------------------------------
// Track Artwork
// --------------------------------------------------

const TrackArtwork = ({ track, size = "h-12 w-12" }) => (
  <div
    className={`${size} relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-violet-500/20 to-blue-500/20`}
  >
    <Disc3 className="h-5 w-5 text-violet-300" />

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

export default function TrackMetricsComparison({ selectedTracks, allTracks }) {
  const renderComparisonCard = (
    title,
    Icon,
    metric,
    getValue,
    suffix = "",
    accent = "violet",
  ) => {
    const winner = getTrackWinner(metric, selectedTracks, allTracks);
    const isTie = winner === "TIE";

    const accentStyles = {
      violet: "bg-violet-500/10 text-violet-400",
      pink: "bg-pink-500/10 text-pink-400",
      blue: "bg-blue-500/10 text-blue-400",
      emerald: "bg-emerald-500/10 text-emerald-400",
      amber: "bg-amber-500/10 text-amber-400",
    };

    return (
      <section
        key={metric}
        className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827] shadow-lg shadow-black/10"
      >
        {/* Metric Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                accentStyles[accent]
              }`}
            >
              <Icon className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h4 className="font-semibold text-white">{title}</h4>

              <p className="mt-0.5 text-xs text-gray-500">
                Track performance comparison
              </p>
            </div>
          </div>

          {isTie && (
            <span className="shrink-0 rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-[10px] font-medium text-blue-400">
              Tied
            </span>
          )}
        </div>

        {/* Comparison Cards */}
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3">
          {selectedTracks.map((track, index) => {
            const isWinner = winner === track.track_url;
            const value = getValue(track);

            return (
              <div
                key={track.track_url}
                className={`relative min-w-0 overflow-hidden rounded-xl border p-3 transition-colors sm:p-4 ${
                  isTie
                    ? "border-blue-500/30 bg-blue-500/[0.07]"
                    : isWinner
                      ? "border-emerald-500/30 bg-emerald-500/[0.07]"
                      : "border-white/[0.06] bg-[#151f32]"
                }`}
              >
                {/* Track Identity */}
                <div className="flex min-w-0 items-center gap-3">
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

                    <div className="mt-1 flex min-w-0 items-center gap-1.5">
                      <Users className="h-3 w-3 shrink-0 text-gray-500" />

                      <p className="truncate text-xs text-gray-400">
                        {track.artist_name}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Metric Value */}
                <div className="mt-5 border-t border-white/[0.06] pt-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    {title}
                  </p>

                  <p className="mt-1 break-words text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {formatNumber(value)}
                    {suffix}
                  </p>
                </div>

                {/* Winner / Tie Status */}
                {isTie && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-blue-400">
                    <Users className="h-3.5 w-3.5" />
                    Tied for the lead
                  </div>
                )}

                {isWinner && !isTie && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                    <Crown className="h-3.5 w-3.5" />
                    Metric leader
                  </div>
                )}

                {!isWinner && !isTie && (
                  <div className="mt-3 text-xs text-gray-600">
                    Comparison result
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Plays Comparison */}
      {renderComparisonCard(
        "Total Plays",
        Play,
        "plays",
        (track) => parseInt(track.plays || 0, 10),
        "",
        "violet",
      )}

      {/* Likes Comparison */}
      {renderComparisonCard(
        "Likes",
        Heart,
        "likes",
        (track) => parseInt(track.likes || 0, 10),
        "",
        "pink",
      )}

      {/* Reposts Comparison */}
      {renderComparisonCard(
        "Reposts",
        Share2,
        "reposts",
        (track) => parseInt(track.reposts || 0, 10),
        "",
        "blue",
      )}

      {/* Playlist Adds Comparison */}
      {renderComparisonCard(
        "Playlist Adds",
        Music,
        "playlist_adds",
        (track) =>
          track.playlist_adds && track.playlist_adds !== "N/A"
            ? parseInt(track.playlist_adds, 10)
            : 0,
        "",
        "emerald",
      )}

      {/* Engagement Rate Comparison */}
      {renderComparisonCard(
        "Engagement Rate",
        TrendingUp,
        "engagement",
        (track) => parseFloat(track.engagement_rate || 0),
        "%",
        "amber",
      )}
    </div>
  );
}
