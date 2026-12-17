"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Play,
  Heart,
  Share2,
  Music,
  ExternalLink,
  Calendar,
  TrendingUp,
  TrendingDown,
  Award,
  Target,
  User,
  ChevronDown,
  ChevronUp,
  Disc3,
  Headphones,
  ListMusic,
  BarChart3,
  Sparkles,
} from "lucide-react";

import { formatNumber, createSlug } from "../../lib/utils";

const getNumericValue = (value) => {
  const number = Number(String(value ?? 0).replace(/,/g, ""));
  return Number.isFinite(number) ? number : 0;
};

const calculateTrackAge = (releaseDate) => {
  if (!releaseDate || releaseDate === "N/A") return null;

  const release = new Date(releaseDate);

  if (Number.isNaN(release.getTime())) return null;

  const diffDays = Math.max(
    0,
    Math.ceil((Date.now() - release.getTime()) / 86400000),
  );

  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffMonths / 12);

  let formatted;

  if (diffYears > 0) {
    formatted = `${diffYears} year${diffYears > 1 ? "s" : ""} ago`;
  } else if (diffMonths > 0) {
    formatted = `${diffMonths} month${diffMonths > 1 ? "s" : ""} ago`;
  } else if (diffDays > 7) {
    const weeks = Math.floor(diffDays / 7);
    formatted = `${weeks} week${weeks > 1 ? "s" : ""} ago`;
  } else if (diffDays > 0) {
    formatted = `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  } else {
    formatted = "Today";
  }

  return { formatted, days: diffDays };
};

function TrackArtwork({ track, size = "large" }) {
  const [imageError, setImageError] = useState(false);

  const dimensions =
    size === "large"
      ? "h-28 w-28 sm:h-36 sm:w-36 lg:h-44 lg:w-44"
      : "h-12 w-12 sm:h-14 sm:w-14";

  const hasArtwork =
    track.album_art && track.album_art !== "N/A" && !imageError;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-violet-600/40 to-blue-600/30 shadow-xl shadow-black/30 ${dimensions}`}
    >
      {hasArtwork ? (
        <img
          src={track.album_art}
          alt={`${track.track_title} artwork`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Music
            className={
              size === "large"
                ? "h-12 w-12 text-white/60 sm:h-16 sm:w-16"
                : "h-5 w-5 text-white/60"
            }
          />
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, color, bg, note, wide }) {
  return (
    <div
      className={`dashboard-card min-w-0 rounded-xl border border-white/[0.07] bg-[#101827]/90 p-3.5 sm:p-5 ${
        wide ? "col-span-2 lg:col-span-1" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[11px] font-medium text-slate-400 sm:text-xs">
          {label}
        </p>

        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${bg}`}
        >
          <Icon className={`h-4 w-4 ${color}`} />
        </div>
      </div>

      <p className="mt-3 truncate text-2xl font-extrabold tracking-tight text-white sm:mt-4 sm:text-3xl">
        {value}
      </p>

      {note && (
        <p className="mt-2 truncate text-[10px] text-slate-500 sm:text-xs">
          {note}
        </p>
      )}
    </div>
  );
}

function SectionHeading({ icon: Icon, title, subtitle, color = "violet" }) {
  const colors = {
    violet: "bg-violet-500/10 text-violet-400",
    blue: "bg-blue-500/10 text-blue-400",
    amber: "bg-amber-500/10 text-amber-400",
    cyan: "bg-cyan-500/10 text-cyan-400",
  };

  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div>
        <h2 className="text-base font-bold text-white sm:text-lg">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export default function TrackDetailPage() {
  const params = useParams();
  const router = useRouter();

  const [track, setTrack] = useState(null);
  const [artist, setArtist] = useState(null);
  const [allTracks, setAllTracks] = useState([]);
  const [artistTracks, setArtistTracks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isTrackInfoExpanded, setIsTrackInfoExpanded] = useState(false);
  const [isPerformanceExpanded, setIsPerformanceExpanded] = useState(false);
  const [isInsightsExpanded, setIsInsightsExpanded] = useState(false);

  const trackSlug = params.slug;

  useEffect(() => {
    let active = true;

    const fetchTrackData = async () => {
      setLoading(true);
      setTrack(null);
      setArtist(null);
      setArtistTracks([]);
      setAllTracks([]);

      try {
        const [trackResponse, artistResponse] = await Promise.all([
          fetch("/api/tracks"),
          fetch("/api/data"),
        ]);

        if (!trackResponse.ok || !artistResponse.ok) {
          throw new Error("Unable to load track data.");
        }

        const [trackResult, artistResult] = await Promise.all([
          trackResponse.json(),
          artistResponse.json(),
        ]);

        if (!active) return;

        const tracks = trackResult.tracks || [];
        const artists = artistResult.data || [];

        setAllTracks(tracks);

        const decodedSlug = decodeURIComponent(trackSlug || "");
        const foundTrack = tracks.find(
          (item) =>
            item.track_title?.toLowerCase() ===
              decodedSlug.replace(/-/g, " ").toLowerCase() ||
            createSlug(item.track_title || "") === decodedSlug.toLowerCase(),
        );

        if (foundTrack) {
          setTrack(foundTrack);

          const foundArtist = artists.find(
            (item) => item.artist_name === foundTrack.artist_name,
          );

          setArtist(foundArtist || null);

          setArtistTracks(
            tracks.filter(
              (item) => item.artist_name === foundTrack.artist_name,
            ),
          );
        }
      } catch (error) {
        console.error("Error fetching track data:", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchTrackData();

    return () => {
      active = false;
    };
  }, [trackSlug]);

  const insights = useMemo(() => {
    if (!track || !artistTracks.length) return null;

    const trackPlays = getNumericValue(track.plays);
    const trackLikes = getNumericValue(track.likes);
    const trackReposts = getNumericValue(track.reposts);

    const avgArtistPlays =
      artistTracks.reduce((sum, item) => sum + getNumericValue(item.plays), 0) /
      artistTracks.length;

    const avgMarketPlays =
      allTracks.length > 0
        ? allTracks.reduce(
            (sum, item) => sum + getNumericValue(item.plays),
            0,
          ) / allTracks.length
        : 0;

    const sortedArtistTracks = [...artistTracks].sort(
      (a, b) => getNumericValue(b.plays) - getNumericValue(a.plays),
    );

    const rankInCatalog =
      sortedArtistTracks.findIndex(
        (item) => item.track_url === track.track_url,
      ) + 1;

    const vsArtistAvg =
      avgArtistPlays > 0
        ? ((trackPlays - avgArtistPlays) / avgArtistPlays) * 100
        : 0;

    const vsMarketAvg =
      avgMarketPlays > 0
        ? ((trackPlays - avgMarketPlays) / avgMarketPlays) * 100
        : 0;

    const engagementScore =
      trackPlays > 0 ? ((trackLikes + trackReposts) / trackPlays) * 100 : 0;

    return {
      avgArtistPlays: Math.round(avgArtistPlays),
      avgMarketPlays: Math.round(avgMarketPlays),
      rankInCatalog,
      totalArtistTracks: artistTracks.length,
      vsArtistAvg: Math.round(vsArtistAvg),
      vsMarketAvg: Math.round(vsMarketAvg),
      engagementScore: engagementScore.toFixed(2),
      isTopPerformer: trackPlays > avgArtistPlays * 1.5,
    };
  }, [track, artistTracks, allTracks]);

  const goToArtist = () => {
    if (!track?.artist_name) return;
    router.push(`/artists/${createSlug(track.artist_name)}`);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d19] px-4">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10">
            <Music className="h-7 w-7 animate-pulse text-violet-400" />
          </div>
          <p className="text-sm font-medium text-slate-300">
            Loading track data...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Preparing your track analytics
          </p>
        </div>
      </div>
    );
  }

  if (!track) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d19] px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
            <Music className="h-8 w-8 text-slate-500" />
          </div>

          <h2 className="text-xl font-bold text-white sm:text-2xl">
            Track Not Found
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Could not find track: {trackSlug}
          </p>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-5 text-sm font-semibold text-violet-300 transition-colors hover:bg-violet-500/20"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const trackAge = calculateTrackAge(track.release_date);

  const engagementRate = getNumericValue(track.engagement_rate);
  const gaugeScore = Math.min(Math.max(engagementRate, 0), 10);
  const gaugeOffset = 2 * Math.PI * 44 * (1 - gaugeScore / 10);

  const performanceLabel =
    engagementRate > 5
      ? "Exceptional Performance"
      : engagementRate > 3
        ? "Strong Performance"
        : engagementRate > 1
          ? "Good Performance"
          : "Building Momentum";

  const otherTracks = artistTracks
    .filter((item) => item.track_url !== track.track_url)
    .sort((a, b) => getNumericValue(b.plays) - getNumericValue(a.plays))
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-[#080d19] text-white">
      {/* Page header */}
      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#080d19]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-3 py-3 sm:px-5 sm:py-4">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="group mb-4 inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs font-medium text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span className="hidden sm:inline">Back to Dashboard</span>
            <span className="sm:hidden">Back</span>
          </button>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3 sm:gap-5">
              <div className="rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-blue-500/10 p-1 shadow-lg shadow-violet-950/20">
                <TrackArtwork track={track} />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Disc3 className="hidden h-4 w-4 shrink-0 text-violet-400 sm:block" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-300 sm:text-xs">
                    Track Analytics
                  </span>
                </div>

                <h1 className="mt-1 break-words text-lg font-extrabold tracking-tight text-white sm:text-2xl lg:text-3xl">
                  {track.track_title}
                </h1>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <button
                    type="button"
                    onClick={goToArtist}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-violet-300 sm:text-sm"
                  >
                    <User className="h-3.5 w-3.5" />
                    {track.artist_name}
                  </button>

                  {trackAge && (
                    <span className="inline-flex items-center gap-1.5 text-[10px] text-slate-500 sm:text-xs">
                      <Calendar className="h-3.5 w-3.5" />
                      Released {trackAge.formatted}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <a
              href={track.track_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-300 transition-all hover:border-violet-400/40 hover:bg-violet-500/15 sm:w-auto sm:px-5"
            >
              <Headphones className="h-4 w-4" />
              Listen on Audiomack
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-5 sm:py-8">
        {/* Key metrics */}
        <section className="mb-7">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-white sm:text-base">
              Track Performance
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
              Key engagement and reach metrics
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
            <MetricCard
              label="Total Plays"
              value={formatNumber(track.plays)}
              icon={Play}
              color="text-violet-400"
              bg="bg-violet-500/10"
              note={
                insights
                  ? `${insights.vsArtistAvg > 0 ? "+" : ""}${insights.vsArtistAvg}% vs artist average`
                  : "Lifetime track plays"
              }
            />

            <MetricCard
              label="Likes"
              value={formatNumber(track.likes)}
              icon={Heart}
              color="text-pink-400"
              bg="bg-pink-500/10"
              note={`${track.engagement_rate || "0"}% engagement`}
            />

            <MetricCard
              label="Reposts"
              value={formatNumber(track.reposts)}
              icon={Share2}
              color="text-blue-400"
              bg="bg-blue-500/10"
              note="Audience shares"
            />

            <MetricCard
              label="Playlist Adds"
              value={
                track.playlist_adds && track.playlist_adds !== "N/A"
                  ? formatNumber(track.playlist_adds)
                  : "N/A"
              }
              icon={ListMusic}
              color="text-emerald-400"
              bg="bg-emerald-500/10"
              note="Playlist placements"
              wide
            />
          </div>
        </section>

        {/* Track information and performance */}
        <section className="mb-7 grid grid-cols-1 gap-4 md:grid-cols-3 sm:gap-5">
          {/* Track information */}
          <div className="dashboard-card rounded-2xl border border-white/[0.07] bg-[#101827]/90 p-4 sm:col-span-2 sm:p-6">
            <button
              type="button"
              onClick={() => setIsTrackInfoExpanded(!isTrackInfoExpanded)}
              aria-expanded={isTrackInfoExpanded}
              className="flex w-full items-center justify-between gap-3 text-left"
            >
              <SectionHeading
                icon={Music}
                title="Track Information"
                subtitle="Release details and catalog data"
                color="violet"
              />

              {isTrackInfoExpanded ? (
                <ChevronUp className="h-5 w-5 shrink-0 text-slate-500" />
              ) : (
                <ChevronDown className="h-5 w-5 shrink-0 text-slate-500" />
              )}
            </button>

            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
                <span className="text-xs text-slate-500">Artist</span>
                <button
                  type="button"
                  onClick={goToArtist}
                  className="max-w-[65%] truncate text-right text-sm font-semibold text-slate-200 transition-colors hover:text-violet-300"
                >
                  {track.artist_name}
                </button>
              </div>

              {track.release_date && track.release_date !== "N/A" && (
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
                  <span className="flex items-center gap-2 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Release Date
                  </span>
                  <span className="text-right text-sm font-semibold text-slate-200">
                    {track.release_date}
                  </span>
                </div>
              )}

              {isTrackInfoExpanded && (
                <>
                  <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
                    <span className="text-xs text-slate-500">
                      Engagement Rate
                    </span>
                    <span className="text-sm font-semibold text-emerald-400">
                      {track.engagement_rate || "0"}%
                    </span>
                  </div>

                  {insights && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">
                        Catalog Ranking
                      </span>
                      <span className="text-sm font-semibold text-white">
                        #{insights.rankInCatalog} of{" "}
                        {insights.totalArtistTracks}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>

            <p className="mt-4 text-center text-[10px] text-slate-600">
              {isTrackInfoExpanded
                ? "Tap to collapse"
                : "Tap to see more information"}
            </p>
          </div>

          {/* Performance score */}
          <div className="rounded-2xl border border-violet-500/15 bg-gradient-to-br from-violet-500/[0.12] via-[#101827] to-blue-500/[0.10] p-4 shadow-xl shadow-black/10 sm:p-6">
            <button
              type="button"
              onClick={() => setIsPerformanceExpanded(!isPerformanceExpanded)}
              aria-expanded={isPerformanceExpanded}
              className="flex w-full items-center justify-between gap-2 text-left"
            >
              <SectionHeading
                icon={Target}
                title="Performance Score"
                subtitle="Engagement quality"
                color="violet"
              />

              {isPerformanceExpanded ? (
                <ChevronUp className="h-5 w-5 shrink-0 text-slate-500" />
              ) : (
                <ChevronDown className="h-5 w-5 shrink-0 text-slate-500" />
              )}
            </button>

            <div className="mt-5 flex flex-col items-center">
              <div className="relative flex h-32 w-32 items-center justify-center">
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 h-full w-full -rotate-90"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-white/[0.07]"
                  />

                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 44}
                    strokeDashoffset={gaugeOffset}
                    className="text-violet-400 transition-all duration-700"
                  />
                </svg>

                <div className="text-center">
                  <p className="text-3xl font-extrabold tracking-tight text-white">
                    {track.engagement_rate || "0"}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500">
                    Engagement
                  </p>
                </div>
              </div>

              <p className="mt-3 text-center text-sm font-semibold text-violet-200">
                {performanceLabel}
              </p>

              {isPerformanceExpanded && (
                <div className="mt-5 w-full rounded-xl border border-white/[0.06] bg-black/20 p-3">
                  <div className="mb-2 flex items-center justify-between text-[10px] text-slate-500">
                    <span>Performance scale</span>
                    <span>0–10%</span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-400 transition-all duration-700"
                      style={{ width: `${gaugeScore * 10}%` }}
                    />
                  </div>

                  <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                    This score reflects the relationship between track plays,
                    likes, and reposts. Higher engagement indicates stronger
                    audience interaction.
                  </p>
                </div>
              )}

              <p className="mt-4 text-[10px] text-slate-500">
                {isPerformanceExpanded
                  ? "Tap to collapse details"
                  : "Tap to see performance details"}
              </p>
            </div>
          </div>
        </section>

        {/* Track insights */}
        {insights && (
          <section className="mb-7 overflow-hidden rounded-2xl border border-violet-500/15 bg-gradient-to-br from-violet-500/[0.07] via-[#101827] to-blue-500/[0.06] p-4 shadow-xl shadow-black/10 sm:p-6">
            <button
              type="button"
              onClick={() => setIsInsightsExpanded(!isInsightsExpanded)}
              aria-expanded={isInsightsExpanded}
              className="flex w-full items-center justify-between gap-3 text-left"
            >
              <SectionHeading
                icon={Sparkles}
                title="Track Insights"
                subtitle="Performance analysis and recommendations"
                color="amber"
              />

              {isInsightsExpanded ? (
                <ChevronUp className="h-5 w-5 shrink-0 text-slate-500" />
              ) : (
                <ChevronDown className="h-5 w-5 shrink-0 text-slate-500" />
              )}
            </button>

            {isInsightsExpanded ? (
              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 sm:gap-4">
                {/* Artist catalog performance */}
                <div className="rounded-xl border border-violet-500/10 bg-[#0b1220]/75 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Award className="h-4 w-4 text-violet-400" />
                    <h3 className="text-sm font-semibold text-slate-200">
                      Artist Catalog Performance
                    </h3>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
                    {insights.isTopPerformer ? (
                      <>
                        🏆{" "}
                        <strong className="text-emerald-400">
                          Top Performer!
                        </strong>{" "}
                        This is the artist&apos;s #{insights.rankInCatalog}{" "}
                        track, performing{" "}
                        <strong className="text-white">
                          {insights.vsArtistAvg}%
                        </strong>{" "}
                        above their average.
                      </>
                    ) : insights.vsArtistAvg > 0 ? (
                      <>
                        Performing{" "}
                        <strong className="text-emerald-400">
                          {insights.vsArtistAvg}%
                        </strong>{" "}
                        above the artist&apos;s average. Ranked #
                        {insights.rankInCatalog} in the catalog.
                      </>
                    ) : (
                      <>
                        Ranked #{insights.rankInCatalog} of{" "}
                        {insights.totalArtistTracks}. Currently{" "}
                        <strong className="text-orange-400">
                          {Math.abs(insights.vsArtistAvg)}%
                        </strong>{" "}
                        below the artist&apos;s average.
                      </>
                    )}
                  </p>
                </div>

                {/* Market comparison */}
                <div className="rounded-xl border border-blue-500/10 bg-[#0b1220]/75 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-blue-400" />
                    <h3 className="text-sm font-semibold text-slate-200">
                      Market Comparison
                    </h3>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
                    {insights.vsMarketAvg > 100 ? (
                      <>
                        🚀{" "}
                        <strong className="text-emerald-400">Viral Hit!</strong>{" "}
                        Performing{" "}
                        <strong className="text-white">
                          {insights.vsMarketAvg}%
                        </strong>{" "}
                        above the market average.
                      </>
                    ) : insights.vsMarketAvg > 50 ? (
                      <>
                        🔥{" "}
                        <strong className="text-emerald-400">Hot Track!</strong>{" "}
                        {insights.vsMarketAvg}% above the market average.
                      </>
                    ) : insights.vsMarketAvg > 0 ? (
                      <>
                        Performing{" "}
                        <strong className="text-emerald-400">
                          {insights.vsMarketAvg}%
                        </strong>{" "}
                        above the market average.
                      </>
                    ) : (
                      <>
                        Currently{" "}
                        <strong className="text-orange-400">
                          {Math.abs(insights.vsMarketAvg)}%
                        </strong>{" "}
                        below the market average. There may be room for
                        additional promotion.
                      </>
                    )}
                  </p>
                </div>

                {/* Engagement analysis */}
                <div className="rounded-xl border border-pink-500/10 bg-[#0b1220]/75 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Heart className="h-4 w-4 text-pink-400" />
                    <h3 className="text-sm font-semibold text-slate-200">
                      Engagement Analysis
                    </h3>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
                    {parseFloat(insights.engagementScore) > 5 ? (
                      <>
                        <strong className="text-emerald-400">
                          Exceptional engagement
                        </strong>{" "}
                        at {insights.engagementScore}%. Fans are highly
                        interactive with this track.
                      </>
                    ) : parseFloat(insights.engagementScore) > 3 ? (
                      <>
                        <strong className="text-emerald-400">
                          Strong engagement
                        </strong>{" "}
                        at {insights.engagementScore}%. Good audience response.
                      </>
                    ) : parseFloat(insights.engagementScore) > 1 ? (
                      <>
                        Moderate engagement at {insights.engagementScore}%.
                        Consider fan activation campaigns.
                      </>
                    ) : (
                      <>
                        Building engagement at {insights.engagementScore}%.
                        Focus on playlist features and social promotion.
                      </>
                    )}
                  </p>
                </div>

                {/* Recommendations */}
                <div className="rounded-xl border border-amber-500/10 bg-[#0b1220]/75 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Target className="h-4 w-4 text-amber-400" />
                    <h3 className="text-sm font-semibold text-slate-200">
                      Recommendations
                    </h3>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
                    {insights.isTopPerformer ? (
                      <>
                        🎯 Leverage this hit! Consider playlist pitching, social
                        promotion, and using it to introduce new releases.
                      </>
                    ) : insights.vsArtistAvg > 0 ? (
                      <>
                        This track is performing above the artist&apos;s
                        average. Targeted promotion and playlist placements may
                        help it grow further.
                      </>
                    ) : (
                      <>
                        Consider reviewing what works in the artist&apos;s top
                        tracks and applying those promotional strategies here.
                      </>
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-5 rounded-xl border border-white/[0.05] bg-[#0b1220]/50 py-5 text-center text-xs text-slate-500">
                Expand to see detailed track analysis and recommendations
              </p>
            )}
          </section>
        )}

        {/* More tracks from artist */}
        {otherTracks.length > 0 && (
          <section className="dashboard-card rounded-2xl border border-white/[0.07] bg-[#101827]/90 p-4 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <SectionHeading
                icon={Disc3}
                title={`More from ${track.artist_name}`}
                subtitle="Other releases by this artist"
                color="violet"
              />

              <button
                type="button"
                onClick={goToArtist}
                className="shrink-0 text-xs font-semibold text-violet-300 transition-colors hover:text-violet-200 sm:text-sm"
              >
                View All
                <span className="ml-1">→</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
              {otherTracks.map((otherTrack) => (
                <button
                  key={otherTrack.track_url}
                  type="button"
                  onClick={() =>
                    router.push(`/tracks/${createSlug(otherTrack.track_title)}`)
                  }
                  className="group flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.025] p-3 text-left transition-all hover:border-violet-400/20 hover:bg-white/[0.055]"
                >
                  <TrackArtwork track={otherTrack} size="small" />

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-slate-200 transition-colors group-hover:text-violet-200">
                      {otherTrack.track_title}
                    </h3>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[10px] text-slate-500 sm:text-xs">
                      <span className="flex items-center gap-1">
                        <Play className="h-3 w-3" />
                        {formatNumber(otherTrack.plays)}
                      </span>

                      <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3" />
                        {otherTrack.engagement_rate || "0"}% eng.
                      </span>
                    </div>
                  </div>

                  <ExternalLink className="h-4 w-4 shrink-0 text-slate-600 transition-colors group-hover:text-violet-400" />
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
