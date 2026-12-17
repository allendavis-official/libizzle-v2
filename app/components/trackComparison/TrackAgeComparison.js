import React from "react";
import {
  Calendar,
  Disc3,
  Clock,
  Sparkles,
  Crown,
  History,
  TrendingUp,
  CalendarDays,
} from "lucide-react";

import {
  calculateTrackAge,
  getAgeCategory,
  getTrackWinner,
} from "../../lib/trackComparisonUtils";

function TrackArtwork({ track }) {
  return (
    <div className="w-12 h-12 shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center">
      {track.album_art ? (
        <img
          src={track.album_art}
          alt={track.track_title}
          className="w-full h-full object-cover"
        />
      ) : (
        <Disc3 className="w-5 h-5 text-indigo-300" />
      )}
    </div>
  );
}

function InsightItem({ icon: Icon, children, color = "text-gray-300" }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${color}`} />
      <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
        {children}
      </p>
    </div>
  );
}

export default function TrackAgeComparison({ selectedTracks, allTracks }) {
  const newestWinner = getTrackWinner("newest", selectedTracks, allTracks);

  const hasAnyReleaseDate = selectedTracks.some(
    (track) => track.release_date && track.release_date !== "N/A",
  );

  const recentTracks = selectedTracks.filter((track) => {
    const age = calculateTrackAge(track.release_date);
    return age && age.days <= 30;
  }).length;

  const classicTracks = selectedTracks.filter((track) => {
    const age = calculateTrackAge(track.release_date);
    return age && age.years >= 2;
  }).length;

  const validAges = selectedTracks
    .map((track) => calculateTrackAge(track.release_date))
    .filter((age) => age !== null);

  const hasDifferentEras = (() => {
    if (validAges.length < 2) return false;

    const maxDays = Math.max(...validAges.map((age) => age.days));
    const minDays = Math.min(...validAges.map((age) => age.days));

    return maxDays - minDays > 365;
  })();

  return (
    <section className="rounded-2xl bg-[#101827] border border-white/[0.07] p-4 sm:p-5 shadow-lg shadow-black/10">
      {/* HEADER */}
      <div className="flex items-start gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
          <Calendar className="w-5 h-5" />
        </div>

        <div className="min-w-0">
          <h4 className="font-bold text-white text-base sm:text-lg">
            Track Age & Release History
          </h4>
          <p className="text-xs text-gray-500 mt-0.5">
            Compare release timelines and catalog longevity
          </p>
        </div>
      </div>

      {/* TRACK CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {selectedTracks.map((track) => {
          const trackAge = calculateTrackAge(track.release_date);
          const ageCategory = getAgeCategory(trackAge);
          const isNewest = newestWinner === track.track_url;

          const hasReleaseDate = trackAge && track.release_date !== "N/A";

          return (
            <div
              key={track.track_url}
              className={`relative rounded-2xl p-4 border transition-all duration-200 ${
                isNewest
                  ? "bg-green-500/[0.07] border-green-500/30"
                  : "bg-[#111b2d] border-white/[0.06] hover:border-indigo-500/30"
              }`}
            >
              {/* TRACK IDENTITY */}
              <div className="flex items-center gap-3 mb-5">
                <TrackArtwork track={track} />

                <div className="min-w-0">
                  <p className="text-xs text-gray-500 truncate">
                    {track.artist_name}
                  </p>
                  <p className="text-sm font-semibold text-white truncate">
                    {track.track_title}
                  </p>
                </div>

                {isNewest && hasReleaseDate && (
                  <div className="ml-auto shrink-0">
                    <Crown className="w-4 h-4 text-green-400" />
                  </div>
                )}
              </div>

              {hasReleaseDate ? (
                <>
                  {/* TRACK AGE */}
                  <div className="mb-3">
                    <p className="text-3xl font-extrabold tracking-tight text-white">
                      {trackAge.formatted}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Track age</p>
                  </div>

                  {/* AGE CATEGORY */}
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span
                      className={`inline-flex items-center rounded-full bg-white/[0.06] border border-white/[0.06] px-2.5 py-1 text-xs font-medium ${ageCategory.color}`}
                    >
                      {ageCategory.label}
                    </span>

                    {isNewest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 border border-green-500/20 px-2.5 py-1 text-xs font-semibold text-green-400">
                        <Sparkles className="w-3 h-3" />
                        Newest
                      </span>
                    )}
                  </div>

                  {/* RELEASE DATE */}
                  <div className="flex items-center gap-2 pt-3 border-t border-white/[0.06]">
                    <CalendarDays className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <div>
                      <p className="text-[10px] text-gray-600 uppercase tracking-wider">
                        Released
                      </p>
                      <p className="text-xs text-gray-300 font-medium">
                        {track.release_date}
                      </p>
                    </div>
                  </div>

                  {/* AGE MILESTONES */}
                  {trackAge.days <= 7 && (
                    <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-green-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      Brand New!
                    </div>
                  )}

                  {isNewest && trackAge.days > 7 && (
                    <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-green-400">
                      <TrendingUp className="w-3.5 h-3.5" />
                      Newest Track
                    </div>
                  )}

                  {trackAge.years >= 2 && (
                    <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-orange-400">
                      <History className="w-3.5 h-3.5" />
                      Standing the test of time
                    </div>
                  )}
                </>
              ) : (
                <div className="py-3">
                  <p className="text-2xl font-bold text-gray-500">Unknown</p>
                  <p className="text-xs text-gray-600 mt-1">
                    No release date data available
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* AGE INSIGHTS */}
      <div className="mt-5 rounded-2xl bg-gradient-to-br from-indigo-500/[0.08] to-violet-500/[0.04] border border-indigo-500/15 p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 flex items-center justify-center">
            <Clock className="w-4 h-4 text-indigo-400" />
          </div>

          <div>
            <h5 className="text-sm font-bold text-white">Age Insights</h5>
            <p className="text-[10px] text-gray-500">
              What the release timelines reveal
            </p>
          </div>
        </div>

        {!hasAnyReleaseDate ? (
          <p className="text-xs sm:text-sm text-gray-400">
            No release date data available for comparison.
          </p>
        ) : (
          <div className="space-y-3">
            {recentTracks > 0 && (
              <InsightItem icon={Sparkles} color="text-green-400">
                New releases are still building momentum — expect growth!
              </InsightItem>
            )}

            {classicTracks > 0 && (
              <InsightItem icon={History} color="text-orange-400">
                Classic tracks with proven staying power show lasting appeal.
              </InsightItem>
            )}

            {hasDifferentEras && (
              <InsightItem icon={TrendingUp} color="text-indigo-400">
                Comparing tracks from different eras provides unique insights
                into longevity vs. recent buzz.
              </InsightItem>
            )}

            {recentTracks === 0 && classicTracks === 0 && !hasDifferentEras && (
              <InsightItem icon={Calendar} color="text-indigo-400">
                Compare the release dates above to explore how these tracks have
                developed over time.
              </InsightItem>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
