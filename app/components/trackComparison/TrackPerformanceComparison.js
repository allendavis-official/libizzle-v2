import React from "react";
import {
  Target,
  Award,
  TrendingUp,
  Disc3,
  Crown,
  Flame,
  Rocket,
  BarChart3,
  Activity,
} from "lucide-react";

import {
  formatNumber,
  calculateTrackMetrics,
  getArtistTracks,
  getTrackWinner,
} from "../../lib/trackComparisonUtils";

function TrackArtwork({ track, size = "w-11 h-11" }) {
  return (
    <div
      className={`${size} shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-white/10 flex items-center justify-center`}
    >
      {track.album_art ? (
        <img
          src={track.album_art}
          alt={track.track_title}
          className="w-full h-full object-cover"
        />
      ) : (
        <Disc3 className="w-5 h-5 text-violet-300" />
      )}
    </div>
  );
}

function SectionHeader({ icon: Icon, title, subtitle, color }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}
      >
        <Icon className="w-5 h-5" />
      </div>

      <div className="min-w-0">
        <h4 className="font-bold text-white text-base sm:text-lg">{title}</h4>
        <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}

function TrackIdentity({ track }) {
  return (
    <div className="flex items-center gap-3 min-w-0 mb-4">
      <TrackArtwork track={track} />

      <div className="min-w-0">
        <p className="text-xs text-gray-500 truncate">{track.artist_name}</p>
        <p className="text-sm font-semibold text-white truncate">
          {track.track_title}
        </p>
      </div>
    </div>
  );
}

function MetricCard({ track, children, winner = false }) {
  return (
    <div
      className={`relative min-w-0 rounded-2xl p-4 border transition-all duration-200 ${
        winner
          ? "bg-green-500/[0.08] border-green-500/30"
          : "bg-[#111b2d] border-white/[0.06] hover:border-violet-500/30"
      }`}
    >
      {winner && (
        <div className="absolute top-3 right-3">
          <Crown className="w-4 h-4 text-green-400" />
        </div>
      )}

      <TrackIdentity track={track} />

      {children}
    </div>
  );
}

export default function TrackPerformanceComparison({
  selectedTracks,
  allTracks,
}) {
  const catalogWinner = getTrackWinner(
    "catalogPerformance",
    selectedTracks,
    allTracks,
  );

  return (
    <div className="space-y-5">
      {/* ARTIST CATALOG PERFORMANCE */}
      <section className="rounded-2xl bg-[#101827] border border-white/[0.07] p-4 sm:p-5 shadow-lg shadow-black/10">
        <SectionHeader
          icon={Award}
          title="Artist Catalog Performance"
          subtitle="How each track performs against its artist's catalog"
          color="bg-violet-500/15 text-violet-400"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {selectedTracks.map((track) => {
            const artistTracks = getArtistTracks(track.artist_name, allTracks);

            const metrics = calculateTrackMetrics(
              track,
              artistTracks,
              allTracks,
            );

            const isWinner = catalogWinner === track.track_url;

            return (
              <MetricCard key={track.track_url} track={track} winner={isWinner}>
                {metrics ? (
                  <>
                    <div className="flex items-end gap-1.5 mb-1">
                      <p
                        className={`text-3xl font-extrabold tracking-tight ${
                          metrics.vsArtistAvg > 0
                            ? "text-green-400"
                            : metrics.vsArtistAvg < 0
                              ? "text-orange-400"
                              : "text-white"
                        }`}
                      >
                        {metrics.vsArtistAvg > 0 ? "+" : ""}
                        {metrics.vsArtistAvg}%
                      </p>
                    </div>

                    <p className="text-xs text-gray-500 mb-4">
                      vs artist average
                    </p>

                    <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gray-500">
                          Catalog ranking
                        </span>
                        <span className="text-xs font-semibold text-white">
                          #{metrics.catalogRank} of {metrics.totalArtistTracks}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gray-500">
                          Artist avg. plays
                        </span>
                        <span className="text-xs font-semibold text-gray-300">
                          {formatNumber(metrics.artistAvgPlays)}
                        </span>
                      </div>
                    </div>

                    {isWinner && (
                      <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-green-400">
                        <Crown className="w-3.5 h-3.5" />
                        Best vs Catalog
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-500">No data available</p>
                )}
              </MetricCard>
            );
          })}
        </div>
      </section>

      {/* MARKET POSITION */}
      <section className="rounded-2xl bg-[#101827] border border-white/[0.07] p-4 sm:p-5 shadow-lg shadow-black/10">
        <SectionHeader
          icon={TrendingUp}
          title="Market Position"
          subtitle="Compare each track against the overall market average"
          color="bg-blue-500/15 text-blue-400"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {selectedTracks.map((track) => {
            const artistTracks = getArtistTracks(track.artist_name, allTracks);

            const metrics = calculateTrackMetrics(
              track,
              artistTracks,
              allTracks,
            );

            return (
              <MetricCard key={track.track_url} track={track}>
                {metrics ? (
                  <>
                    <p
                      className={`text-3xl font-extrabold tracking-tight ${
                        metrics.vsMarketAvg > 0
                          ? "text-blue-400"
                          : metrics.vsMarketAvg < 0
                            ? "text-orange-400"
                            : "text-white"
                      }`}
                    >
                      {metrics.vsMarketAvg > 0 ? "+" : ""}
                      {metrics.vsMarketAvg}%
                    </p>

                    <p className="text-xs text-gray-500 mb-4">
                      vs market average
                    </p>

                    <div className="pt-3 border-t border-white/[0.06]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gray-500">
                          Market avg. plays
                        </span>
                        <span className="text-xs font-semibold text-gray-300">
                          {formatNumber(metrics.marketAvgPlays)}
                        </span>
                      </div>
                    </div>

                    {metrics.vsMarketAvg > 100 && (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 px-2.5 py-1 text-xs font-semibold text-orange-400">
                        <Flame className="w-3.5 h-3.5" />
                        Viral Hit!
                      </div>
                    )}

                    {metrics.vsMarketAvg > 50 && metrics.vsMarketAvg <= 100 && (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-green-500/10 border border-green-500/20 px-2.5 py-1 text-xs font-semibold text-green-400">
                        <TrendingUp className="w-3.5 h-3.5" />
                        Strong Performer
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-500">No data available</p>
                )}
              </MetricCard>
            );
          })}
        </div>
      </section>

      {/* DAILY MOMENTUM */}
      <section className="rounded-2xl bg-[#101827] border border-white/[0.07] p-4 sm:p-5 shadow-lg shadow-black/10">
        <SectionHeader
          icon={Target}
          title="Daily Momentum"
          subtitle="Average plays generated per day since release"
          color="bg-emerald-500/15 text-emerald-400"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {selectedTracks.map((track) => {
            const artistTracks = getArtistTracks(track.artist_name, allTracks);

            const metrics = calculateTrackMetrics(
              track,
              artistTracks,
              allTracks,
            );

            return (
              <MetricCard key={track.track_url} track={track}>
                {metrics && metrics.trackAge ? (
                  <>
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-400" />

                      <p className="text-3xl font-extrabold tracking-tight text-emerald-400">
                        {formatNumber(metrics.playsPerDay)}
                      </p>
                    </div>

                    <p className="text-xs text-gray-500 mb-4">
                      average plays per day
                    </p>

                    <div className="pt-3 border-t border-white/[0.06]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gray-500">Track age</span>
                        <span className="text-xs font-semibold text-gray-300">
                          {metrics.trackAge.formatted}
                        </span>
                      </div>
                    </div>

                    {metrics.playsPerDay > 1000 && (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-green-500/10 border border-green-500/20 px-2.5 py-1 text-xs font-semibold text-green-400">
                        <Rocket className="w-3.5 h-3.5" />
                        High Velocity
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-2">
                    <p className="text-xl font-bold text-gray-500">N/A</p>
                    <p className="text-xs text-gray-600 mt-1">
                      No release date available
                    </p>
                  </div>
                )}
              </MetricCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
