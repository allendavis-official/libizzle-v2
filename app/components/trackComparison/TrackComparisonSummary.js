import React from "react";
import {
  BarChart3,
  Play,
  Heart,
  TrendingUp,
  Globe,
  Calendar,
  History,
  Trophy,
  Crown,
  Disc3,
  Sparkles,
} from "lucide-react";

import {
  formatNumber,
  calculateTrackAge,
  calculateTrackMetrics,
  getArtistTracks,
} from "../../lib/trackComparisonUtils";

function TrackArtwork({ track }) {
  return (
    <div className="w-12 h-12 shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-white/10 flex items-center justify-center">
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

function WinnerCard({ icon: Icon, title, track, value, accent }) {
  if (!track) return null;

  return (
    <div className="group rounded-2xl bg-[#111b2d] border border-white/[0.06] p-4 hover:border-violet-500/30 transition-all duration-200">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center ${accent}`}
        >
          <Icon className="w-4 h-4" />
        </div>

        <Crown className="w-4 h-4 text-yellow-500/70" />
      </div>

      <p className="text-[10px] uppercase tracking-wider font-semibold text-gray-500 mb-2">
        {title}
      </p>

      <div className="flex items-center gap-3 min-w-0">
        <TrackArtwork track={track} />

        <div className="min-w-0">
          <p className="text-sm font-bold text-white truncate">
            {track.track_title}
          </p>
          <p className="text-xs text-gray-500 truncate mt-0.5">
            {track.artist_name}
          </p>
        </div>
      </div>

      {value !== undefined && value !== null && (
        <div className="mt-4 pt-3 border-t border-white/[0.06]">
          <p className="text-sm font-bold text-white">{value}</p>
        </div>
      )}
    </div>
  );
}

export default function TrackComparisonSummary({ selectedTracks, allTracks }) {
  if (!selectedTracks || selectedTracks.length === 0) {
    return null;
  }

  // Find winners for each category
  const mostPlays = selectedTracks.reduce((prev, curr) =>
    parseInt(curr.plays || 0) > parseInt(prev.plays || 0) ? curr : prev,
  );

  const bestEngagement = selectedTracks.reduce((prev, curr) =>
    parseFloat(curr.engagement_rate || 0) >
    parseFloat(prev.engagement_rate || 0)
      ? curr
      : prev,
  );

  const newestTrack = selectedTracks.reduce((prev, curr) => {
    const prevAge = calculateTrackAge(prev.release_date);
    const currAge = calculateTrackAge(curr.release_date);

    if (!prevAge) return curr;
    if (!currAge) return prev;

    return currAge.days < prevAge.days ? curr : prev;
  });

  const oldestTrack = selectedTracks.reduce((prev, curr) => {
    const prevAge = calculateTrackAge(prev.release_date);
    const currAge = calculateTrackAge(curr.release_date);

    if (!prevAge) return curr;
    if (!currAge) return prev;

    return currAge.days > prevAge.days ? curr : prev;
  });

  const bestCatalogPerformer = selectedTracks.reduce((prev, curr) => {
    const prevArtistTracks = getArtistTracks(prev.artist_name, allTracks);
    const currArtistTracks = getArtistTracks(curr.artist_name, allTracks);

    const prevMetrics = calculateTrackMetrics(
      prev,
      prevArtistTracks,
      allTracks,
    );

    const currMetrics = calculateTrackMetrics(
      curr,
      currArtistTracks,
      allTracks,
    );

    if (!prevMetrics) return curr;
    if (!currMetrics) return prev;

    return currMetrics.vsArtistAvg > prevMetrics.vsArtistAvg ? curr : prev;
  });

  const bestMarketPerformer = selectedTracks.reduce((prev, curr) => {
    const prevArtistTracks = getArtistTracks(prev.artist_name, allTracks);
    const currArtistTracks = getArtistTracks(curr.artist_name, allTracks);

    const prevMetrics = calculateTrackMetrics(
      prev,
      prevArtistTracks,
      allTracks,
    );

    const currMetrics = calculateTrackMetrics(
      curr,
      currArtistTracks,
      allTracks,
    );

    if (!prevMetrics) return curr;
    if (!currMetrics) return prev;

    return currMetrics.vsMarketAvg > prevMetrics.vsMarketAvg ? curr : prev;
  });

  const mostLiked = selectedTracks.reduce((prev, curr) =>
    parseInt(curr.likes || 0) > parseInt(prev.likes || 0) ? curr : prev,
  );

  // Supporting metrics
  const catalogArtistTracks = getArtistTracks(
    bestCatalogPerformer.artist_name,
    allTracks,
  );

  const catalogMetrics = calculateTrackMetrics(
    bestCatalogPerformer,
    catalogArtistTracks,
    allTracks,
  );

  const marketArtistTracks = getArtistTracks(
    bestMarketPerformer.artist_name,
    allTracks,
  );

  const marketMetrics = calculateTrackMetrics(
    bestMarketPerformer,
    marketArtistTracks,
    allTracks,
  );

  const newestAge = calculateTrackAge(newestTrack.release_date);
  const oldestAge = calculateTrackAge(oldestTrack.release_date);

  return (
    <section className="relative overflow-hidden rounded-2xl bg-[#101827] border border-violet-500/20 shadow-xl shadow-black/20">
      {/* DECORATIVE BACKGROUND */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/[0.06] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/[0.05] rounded-full blur-3xl pointer-events-none" />

      <div className="relative p-4 sm:p-6">
        {/* HEADER */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-violet-500/20 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-violet-400" />
          </div>

          <div>
            <h4 className="text-lg sm:text-xl font-extrabold text-white">
              Comparison Summary
            </h4>
            <p className="text-xs text-gray-500 mt-0.5">
              The standout performers across your selected tracks
            </p>
          </div>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          <WinnerCard
            icon={Play}
            title="Most Plays"
            track={mostPlays}
            value={`${formatNumber(mostPlays.plays)} plays`}
            accent="bg-blue-500/15 text-blue-400"
          />

          <WinnerCard
            icon={Heart}
            title="Best Engagement"
            track={bestEngagement}
            value={`${bestEngagement.engagement_rate}% engagement rate`}
            accent="bg-pink-500/15 text-pink-400"
          />

          {catalogMetrics && (
            <WinnerCard
              icon={BarChart3}
              title="Best vs Artist Catalog"
              track={bestCatalogPerformer}
              value={`${catalogMetrics.vsArtistAvg > 0 ? "+" : ""}${catalogMetrics.vsArtistAvg}% vs artist average`}
              accent="bg-violet-500/15 text-violet-400"
            />
          )}

          {marketMetrics && (
            <WinnerCard
              icon={Globe}
              title="Best vs Market"
              track={bestMarketPerformer}
              value={`${marketMetrics.vsMarketAvg > 0 ? "+" : ""}${marketMetrics.vsMarketAvg}% vs market average`}
              accent="bg-cyan-500/15 text-cyan-400"
            />
          )}

          {newestAge && (
            <WinnerCard
              icon={Sparkles}
              title="Newest Release"
              track={newestTrack}
              value={newestAge.formatted}
              accent="bg-green-500/15 text-green-400"
            />
          )}

          {oldestAge && newestTrack.track_url !== oldestTrack.track_url && (
            <WinnerCard
              icon={History}
              title="Oldest Track"
              track={oldestTrack}
              value={oldestAge.formatted}
              accent="bg-orange-500/15 text-orange-400"
            />
          )}

          <WinnerCard
            icon={Heart}
            title="Most Liked"
            track={mostLiked}
            value={`${formatNumber(mostLiked.likes)} likes`}
            accent="bg-rose-500/15 text-rose-400"
          />
        </div>

        {/* FOOTER */}
        <div className="mt-5 pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <BarChart3 className="w-3.5 h-3.5 text-violet-400" />
            <span>
              Analysis based on {selectedTracks.length} selected tracks
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Trophy className="w-3.5 h-3.5 text-yellow-500" />
            <span>Track Comparison Report</span>
          </div>
        </div>
      </div>
    </section>
  );
}
