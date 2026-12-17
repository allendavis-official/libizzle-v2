"use client";

import React, { useMemo, useState } from "react";
import {
  Users,
  Play,
  TrendingUp,
  Music,
  BarChart3,
  X,
  Calendar,
  Search,
  Crown,
  Award,
  Zap,
  Disc3,
  Plus,
  ArrowUpRight,
} from "lucide-react";

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const toNumber = (value) => {
  const number = Number(
    String(value ?? 0)
      .replace(/,/g, "")
      .trim(),
  );
  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value) => {
  const number = toNumber(value);

  if (number >= 1000000) return `${(number / 1000000).toFixed(1)}M`;
  if (number >= 1000) return `${(number / 1000).toFixed(1)}K`;

  return Math.round(number).toLocaleString();
};

const calculateEngagement = (plays, followers) => {
  const p = toNumber(plays);
  const f = toNumber(followers);

  if (f <= 0) return "0.00";

  return (p / f).toFixed(2);
};

const calculateTenure = (memberSince) => {
  if (!memberSince || memberSince === "N/A") return null;

  const joinDate = new Date(memberSince);

  if (Number.isNaN(joinDate.getTime())) return null;

  const now = new Date();
  const diffTime = Math.max(0, now - joinDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffMonths / 12);

  return {
    days: diffDays,
    months: diffMonths,
    years: diffYears,
    formatted:
      diffYears > 0
        ? `${diffYears} year${diffYears > 1 ? "s" : ""}`
        : diffMonths > 0
          ? `${diffMonths} month${diffMonths > 1 ? "s" : ""}`
          : `${diffDays} day${diffDays !== 1 ? "s" : ""}`,
  };
};

const getTenureInsight = (tenure, followers) => {
  if (!tenure) return null;

  const followersPerMonth = toNumber(followers) / Math.max(1, tenure.months);

  let category = "Veteran";
  let color = "text-orange-400";
  let background = "bg-orange-500/10 border-orange-500/20";

  if (tenure.months < 6) {
    category = "Newcomer";
    color = "text-emerald-400";
    background = "bg-emerald-500/10 border-emerald-500/20";
  } else if (tenure.months < 12) {
    category = "Emerging";
    color = "text-violet-400";
    background = "bg-violet-500/10 border-violet-500/20";
  } else if (tenure.years < 3) {
    category = "Established";
    color = "text-amber-400";
    background = "bg-amber-500/10 border-amber-500/20";
  }

  return {
    category,
    color,
    background,
    followersPerMonth: Math.round(followersPerMonth),
  };
};

const getGrowthRate = (artist) => {
  const tenure = calculateTenure(artist.member_since);

  if (!tenure) return 0;

  return toNumber(artist.followers) / Math.max(1, tenure.months);
};

// --------------------------------------------------
// Reusable UI
// --------------------------------------------------

// Artist profile image with initials fallback
const ArtistImage = ({ artist, size = "h-10 w-10" }) => (
  <div
    className={`${size} relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-gradient-to-br from-violet-500/30 to-blue-500/30`}
  >
    <span className="text-sm font-bold text-white">
      {(artist?.artist_name || "A").charAt(0).toUpperCase()}
    </span>

    {artist?.profile_image && (
      <img
        src={artist.profile_image}
        alt={`${artist.artist_name || "Artist"} profile`}
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
    )}
  </div>
);

// Track artwork with fallback icon
const TrackArtwork = ({ track, size = "h-14 w-14" }) => (
  <div
    className={`${size} relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-violet-500/20 to-blue-500/20`}
  >
    <Disc3 className="h-6 w-6 text-violet-300" />

    {track?.album_art && (
      <img
        src={track.album_art}
        alt={`${track.track_title || "Track"} cover`}
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
    )}
  </div>
);

const SectionCard = ({ icon: Icon, title, subtitle, children }) => (
  <section className="dashboard-card min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827]">
    <div className="flex items-start gap-3 border-b border-white/[0.06] px-4 py-4 sm:px-5">
      {Icon && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
          <Icon className="h-4 w-4" />
        </div>
      )}

      <div className="min-w-0">
        <h3 className="font-semibold text-white">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
      </div>
    </div>

    <div className="p-3 sm:p-5">{children}</div>
  </section>
);

const ArtistGrid = ({ children, count }) => (
  <div
    className="grid grid-cols-1 gap-3 sm:gap-4"
    style={{
      gridTemplateColumns:
        count > 1 ? `repeat(${count}, minmax(0, 1fr))` : "minmax(0, 1fr)",
    }}
  >
    {children}
  </div>
);

const MetricTile = ({
  artist,
  value,
  detail,
  winner,
  tie,
  winnerLabel = "Leader",
}) => (
  <div
    className={`min-w-0 rounded-xl border p-3 transition-colors sm:p-4 ${
      tie
        ? "border-blue-500/40 bg-blue-500/[0.08]"
        : winner
          ? "border-emerald-500/40 bg-emerald-500/[0.08]"
          : "border-white/[0.06] bg-[#151f32]"
    }`}
  >
    <div className="mb-3 flex min-w-0 items-center gap-2">
      <ArtistImage artist={artist} size="h-9 w-9" />

      <p className="truncate text-xs font-medium text-gray-300 sm:text-sm">
        {artist.artist_name}
      </p>
    </div>

    <p className="break-words text-xl font-bold tracking-tight text-white sm:text-2xl">
      {value}
    </p>

    {detail && (
      <p className="mt-1 break-words text-xs text-gray-500">{detail}</p>
    )}

    {tie && (
      <p className="mt-2 flex items-center gap-1 text-xs font-medium text-blue-400">
        <Users className="h-3 w-3" />
        Tied
      </p>
    )}

    {winner && !tie && (
      <p className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-400">
        <Crown className="h-3 w-3" />
        {winnerLabel}
      </p>
    )}
  </div>
);

const ProgressBar = ({ value, max, color = "bg-violet-500" }) => {
  const percentage =
    max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  return (
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
};

// --------------------------------------------------
// Main component
// --------------------------------------------------

const ArtistComparisonTool = ({ artists = [], tracks = [] }) => {
  const [selectedArtists, setSelectedArtists] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredArtists = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return [];

    return artists
      .filter((artist) => artist.artist_name?.toLowerCase().includes(term))
      .filter(
        (artist) =>
          !selectedArtists.some((selected) => selected.url === artist.url),
      )
      .slice(0, 6);
  }, [artists, searchTerm, selectedArtists]);

  const addArtist = (artist) => {
    setSelectedArtists((current) => {
      if (
        current.length >= 3 ||
        current.some((item) => item.url === artist.url)
      ) {
        return current;
      }

      return [...current, artist];
    });

    setSearchTerm("");
  };

  const removeArtist = (artistUrl) => {
    setSelectedArtists((current) =>
      current.filter((artist) => artist.url !== artistUrl),
    );
  };

  const getArtistTracks = (artistName) =>
    tracks.filter((track) => track.artist_name === artistName);

  const calculateCatalogMetrics = (artistName) => {
    const artistTracks = getArtistTracks(artistName);

    if (artistTracks.length === 0) {
      return {
        totalTracks: 0,
        avgPlays: 0,
        totalPlays: 0,
        topTrack: null,
        consistency: 0,
      };
    }

    const totalPlays = artistTracks.reduce(
      (sum, track) => sum + toNumber(track.plays),
      0,
    );

    const avgPlays = totalPlays / artistTracks.length;

    const topTrack = artistTracks.reduce((previous, current) =>
      toNumber(current.plays) > toNumber(previous.plays) ? current : previous,
    );

    const variance =
      artistTracks.reduce((sum, track) => {
        const difference = toNumber(track.plays) - avgPlays;
        return sum + difference * difference;
      }, 0) / artistTracks.length;

    const standardDeviation = Math.sqrt(variance);

    const consistency =
      avgPlays > 0
        ? Math.max(0, Math.min(100, 100 - (standardDeviation / avgPlays) * 100))
        : 0;

    return {
      totalTracks: artistTracks.length,
      avgPlays: Math.round(avgPlays),
      totalPlays,
      topTrack,
      consistency: Math.round(consistency),
    };
  };

  const getMetricValue = (artist, metric) => {
    if (metric === "followers") return toNumber(artist.followers);
    if (metric === "plays") return toNumber(artist.total_plays);

    if (metric === "engagement") {
      return toNumber(
        calculateEngagement(artist.total_plays, artist.followers),
      );
    }

    if (metric === "catalog") {
      return calculateCatalogMetrics(artist.artist_name).totalTracks;
    }

    if (metric === "consistency") {
      return calculateCatalogMetrics(artist.artist_name).consistency;
    }

    return 0;
  };

  const getWinner = (metric) => {
    if (selectedArtists.length < 2) return null;

    const values = selectedArtists.map((artist) =>
      getMetricValue(artist, metric),
    );

    const maxValue = Math.max(...values);
    const winners = values.filter((value) => value === maxValue);

    if (winners.length > 1) return "TIE";

    const winnerIndex = values.indexOf(maxValue);

    return selectedArtists[winnerIndex]?.url || null;
  };

  const growthLeader = useMemo(() => {
    if (selectedArtists.length < 2) return null;

    const rates = selectedArtists.map(getGrowthRate);
    const maxRate = Math.max(...rates);

    if (maxRate <= 0) return null;

    const winnerIndexes = rates
      .map((rate, index) => (rate === maxRate ? index : -1))
      .filter((index) => index !== -1);

    if (winnerIndexes.length > 1) return "TIE";

    return selectedArtists[winnerIndexes[0]]?.url || null;
  }, [selectedArtists]);

  const tenureLeaders = useMemo(() => {
    const validTenures = selectedArtists
      .map((artist) => ({
        artist,
        tenure: calculateTenure(artist.member_since),
      }))
      .filter((item) => item.tenure);

    if (validTenures.length === 0) {
      return { veteran: null, newest: null };
    }

    const longest = Math.max(...validTenures.map((item) => item.tenure.days));
    const shortest = Math.min(...validTenures.map((item) => item.tenure.days));

    return {
      veteran: validTenures.find((item) => item.tenure.days === longest)?.artist
        .url,
      newest: validTenures.find((item) => item.tenure.days === shortest)?.artist
        .url,
    };
  }, [selectedArtists]);

  const summary = useMemo(() => {
    if (selectedArtists.length < 2) return null;

    const highest = (getter) =>
      selectedArtists.reduce((previous, current) =>
        getter(current) > getter(previous) ? current : previous,
      );

    const fanbase = highest((artist) => toNumber(artist.followers));
    const plays = highest((artist) => toNumber(artist.total_plays));

    const engagement = highest((artist) =>
      toNumber(calculateEngagement(artist.total_plays, artist.followers)),
    );

    const catalog = highest(
      (artist) => calculateCatalogMetrics(artist.artist_name).totalTracks,
    );

    const growth = highest(getGrowthRate);

    return { fanbase, plays, engagement, catalog, growth };
  }, [selectedArtists, tracks]);

  if (artists.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.07] bg-[#101827] p-8 text-center sm:p-12">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10">
          <BarChart3 className="h-8 w-8 text-violet-400" />
        </div>

        <h3 className="text-xl font-semibold text-white">No Artist Data</h3>

        <p className="mx-auto mt-2 max-w-sm text-sm text-gray-400">
          Run the scraper to enable artist comparisons.
        </p>
      </div>
    );
  }

  const columns = selectedArtists.length;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Artist selection */}
      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827]">
        <div className="border-b border-white/[0.06] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
                  <Users className="h-4 w-4" />
                </div>

                <h3 className="font-semibold text-white">Compare Artists</h3>
              </div>

              <p className="mt-2 text-sm text-gray-400">
                Select up to three artists to compare their performance.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-300 sm:self-center">
              <Users className="h-3.5 w-3.5" />
              {selectedArtists.length}/3 selected
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={
                columns >= 3
                  ? "Maximum of 3 artists selected"
                  : "Search for an artist..."
              }
              disabled={columns >= 3}
              className="w-full rounded-xl border border-white/[0.08] bg-[#080d19] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            />

            {searchTerm && columns < 3 && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {searchTerm.trim() && columns < 3 && (
            <div className="mt-2 overflow-hidden rounded-xl border border-white/[0.08] bg-[#151f32]">
              {filteredArtists.length > 0 ? (
                filteredArtists.map((artist) => (
                  <button
                    key={artist.url}
                    type="button"
                    onClick={() => addArtist(artist)}
                    className="flex w-full items-center justify-between gap-3 border-b border-white/[0.05] px-4 py-3 text-left transition last:border-0 hover:bg-violet-500/[0.08]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ArtistImage artist={artist} size="h-11 w-11" />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {artist.artist_name}
                        </p>

                        <p className="mt-0.5 text-xs text-gray-500">
                          {formatNumber(artist.followers)} followers
                        </p>
                      </div>
                    </div>

                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
                      <Plus className="h-4 w-4" />
                    </div>
                  </button>
                ))
              ) : (
                <p className="px-4 py-4 text-sm text-gray-400">
                  No matching artists found.
                </p>
              )}
            </div>
          )}

          {/* Selected artists */}
          <div className="mt-4">
            {selectedArtists.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selectedArtists.map((artist, index) => (
                  <div
                    key={artist.url}
                    className="flex max-w-full items-center gap-2 rounded-xl border border-violet-500/20 bg-violet-500/[0.08] py-2 pl-3 pr-2"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-violet-500/20 text-[10px] font-bold text-violet-300">
                      {index + 1}
                    </span>

                    <ArtistImage artist={artist} size="h-7 w-7" />

                    <span className="max-w-[180px] truncate text-sm font-medium text-white">
                      {artist.artist_name}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeArtist(artist.url)}
                      aria-label={`Remove ${artist.artist_name}`}
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/[0.1] px-4 py-6 text-center">
                <Users className="mx-auto mb-2 h-6 w-6 text-gray-600" />

                <p className="text-sm text-gray-400">
                  Search and select artists above to begin comparing.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Comparison results */}
      {selectedArtists.length >= 2 && (
        <div className="space-y-5 sm:space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-white">
                Head-to-Head Comparison
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                Comparing {columns} artists across key performance metrics.
              </p>
            </div>

            <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] px-3 py-1.5 text-xs text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5" />
              Live comparison
            </div>
          </div>

          {/* Followers */}
          <SectionCard
            icon={Users}
            title="Followers"
            subtitle="Audience size across the platform"
          >
            <ArtistGrid count={columns}>
              {selectedArtists.map((artist) => {
                const winner = getWinner("followers");
                const tie = winner === "TIE";

                return (
                  <MetricTile
                    key={artist.url}
                    artist={artist}
                    value={formatNumber(artist.followers)}
                    winner={winner === artist.url}
                    tie={tie}
                    winnerLabel="Largest Fanbase"
                  />
                );
              })}
            </ArtistGrid>
          </SectionCard>

          {/* Total plays */}
          <SectionCard
            icon={Play}
            title="Total Account Plays"
            subtitle="Total plays accumulated across the artist's account"
          >
            <ArtistGrid count={columns}>
              {selectedArtists.map((artist) => {
                const winner = getWinner("plays");
                const tie = winner === "TIE";

                return (
                  <MetricTile
                    key={artist.url}
                    artist={artist}
                    value={formatNumber(artist.total_plays)}
                    winner={winner === artist.url}
                    tie={tie}
                    winnerLabel="Most Plays"
                  />
                );
              })}
            </ArtistGrid>
          </SectionCard>

          {/* Engagement */}
          <SectionCard
            icon={TrendingUp}
            title="Engagement Rate"
            subtitle="Total account plays per follower"
          >
            <ArtistGrid count={columns}>
              {selectedArtists.map((artist) => {
                const winner = getWinner("engagement");
                const tie = winner === "TIE";

                return (
                  <MetricTile
                    key={artist.url}
                    artist={artist}
                    value={`${calculateEngagement(
                      artist.total_plays,
                      artist.followers,
                    )}x`}
                    detail="Plays per follower"
                    winner={winner === artist.url}
                    tie={tie}
                    winnerLabel="Best Engagement"
                  />
                );
              })}
            </ArtistGrid>
          </SectionCard>

          {/* Catalog comparisons */}
          {tracks.length > 0 && (
            <>
              {/* Catalog size */}
              <SectionCard
                icon={Music}
                title="Catalog Size"
                subtitle="Number of tracks and average plays per track"
              >
                <ArtistGrid count={columns}>
                  {selectedArtists.map((artist) => {
                    const metrics = calculateCatalogMetrics(artist.artist_name);
                    const winner = getWinner("catalog");

                    return (
                      <MetricTile
                        key={artist.url}
                        artist={artist}
                        value={`${metrics.totalTracks} tracks`}
                        detail={`Average: ${formatNumber(
                          metrics.avgPlays,
                        )} plays/track`}
                        winner={winner === artist.url}
                        winnerLabel="Largest Catalog"
                      />
                    );
                  })}
                </ArtistGrid>
              </SectionCard>

              {/* Platform tenure */}
              <SectionCard
                icon={Calendar}
                title="Platform Tenure & Growth"
                subtitle="Account age and estimated follower growth per month"
              >
                <ArtistGrid count={columns}>
                  {selectedArtists.map((artist) => {
                    const tenure = calculateTenure(artist.member_since);

                    const insight = tenure
                      ? getTenureInsight(tenure, artist.followers)
                      : null;

                    const followersPerMonth = getGrowthRate(artist);
                    const isBestGrowth = growthLeader === artist.url;
                    const isGrowthTie = growthLeader === "TIE";

                    const isVeteran =
                      tenure && tenureLeaders.veteran === artist.url;

                    const isNewest =
                      tenure && tenureLeaders.newest === artist.url;

                    return (
                      <div
                        key={artist.url}
                        className={`min-w-0 rounded-xl border p-3 sm:p-4 ${
                          isBestGrowth
                            ? "border-emerald-500/40 bg-emerald-500/[0.08]"
                            : "border-white/[0.06] bg-[#151f32]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <ArtistImage artist={artist} size="h-9 w-9" />

                          <p className="truncate text-xs font-medium text-gray-300 sm:text-sm">
                            {artist.artist_name}
                          </p>
                        </div>

                        {tenure ? (
                          <>
                            <p className="mt-2 text-xl font-bold text-white sm:text-2xl">
                              {tenure.formatted}
                            </p>

                            {insight && (
                              <span
                                className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-medium sm:text-xs ${insight.color} ${insight.background}`}
                              >
                                {insight.category}
                              </span>
                            )}

                            <div className="mt-4 border-t border-white/[0.06] pt-3">
                              <p className="text-xs text-gray-500">
                                Estimated follower growth
                              </p>

                              <p className="mt-1 text-sm font-semibold text-white">
                                {formatNumber(followersPerMonth)}

                                <span className="ml-1 text-xs font-normal text-gray-500">
                                  / month
                                </span>
                              </p>
                            </div>

                            <p className="mt-2 text-xs text-gray-500">
                              Since {artist.member_since}
                            </p>

                            {isGrowthTie && (
                              <p className="mt-3 text-xs font-medium text-blue-400">
                                🤝 Tied for fastest growth
                              </p>
                            )}

                            {isBestGrowth && !isGrowthTie && (
                              <p className="mt-3 flex items-center gap-1 text-xs font-medium text-emerald-400">
                                <Zap className="h-3 w-3" />
                                Fastest Growth
                              </p>
                            )}

                            {isVeteran && !isBestGrowth && (
                              <p className="mt-3 text-xs font-medium text-orange-400">
                                Platform Veteran
                              </p>
                            )}

                            {isNewest && !isBestGrowth && (
                              <p className="mt-3 text-xs font-medium text-violet-400">
                                Newest Artist
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="mt-3 text-sm text-gray-500">
                            No tenure data available
                          </p>
                        )}
                      </div>
                    );
                  })}
                </ArtistGrid>
              </SectionCard>

              {/* Consistency */}
              <SectionCard
                icon={BarChart3}
                title="Consistency Score"
                subtitle="How evenly an artist's tracks perform across their catalog"
              >
                <ArtistGrid count={columns}>
                  {selectedArtists.map((artist) => {
                    const metrics = calculateCatalogMetrics(artist.artist_name);
                    const winner = getWinner("consistency");
                    const tie = winner === "TIE";

                    return (
                      <div
                        key={artist.url}
                        className={`min-w-0 rounded-xl border p-3 sm:p-4 ${
                          tie
                            ? "border-blue-500/40 bg-blue-500/[0.08]"
                            : winner === artist.url
                              ? "border-emerald-500/40 bg-emerald-500/[0.08]"
                              : "border-white/[0.06] bg-[#151f32]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <ArtistImage artist={artist} size="h-9 w-9" />

                          <p className="truncate text-xs font-medium text-gray-300 sm:text-sm">
                            {artist.artist_name}
                          </p>
                        </div>

                        <p className="mt-2 text-2xl font-bold text-white">
                          {metrics.consistency}
                          <span className="text-sm text-gray-500">/100</span>
                        </p>

                        <ProgressBar
                          value={metrics.consistency}
                          max={100}
                          color="bg-gradient-to-r from-violet-500 to-blue-500"
                        />

                        <p className="mt-3 text-xs text-gray-400">
                          {metrics.consistency > 70
                            ? "Very consistent"
                            : metrics.consistency > 50
                              ? "Moderately consistent"
                              : "Hit-driven"}
                        </p>

                        {tie && (
                          <p className="mt-2 text-xs font-medium text-blue-400">
                            🤝 Tied
                          </p>
                        )}

                        {winner === artist.url && !tie && (
                          <p className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-400">
                            <Crown className="h-3 w-3" />
                            Most Consistent
                          </p>
                        )}
                      </div>
                    );
                  })}
                </ArtistGrid>
              </SectionCard>

              {/* Biggest hit */}
              <SectionCard
                icon={Award}
                title="Biggest Hit"
                subtitle="The highest-performing track in each artist's catalog"
              >
                <ArtistGrid count={columns}>
                  {selectedArtists.map((artist) => {
                    const metrics = calculateCatalogMetrics(artist.artist_name);

                    return (
                      <div
                        key={artist.url}
                        className="min-w-0 rounded-xl border border-white/[0.06] bg-[#151f32] p-3 sm:p-4"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <ArtistImage artist={artist} size="h-9 w-9" />

                          <p className="truncate text-xs font-medium text-gray-300 sm:text-sm">
                            {artist.artist_name}
                          </p>
                        </div>

                        {metrics.topTrack ? (
                          <>
                            <div className="mt-3 flex min-w-0 items-center gap-3">
                              <TrackArtwork
                                track={metrics.topTrack}
                                size="h-16 w-16"
                              />

                              <div className="min-w-0">
                                <p className="break-words text-sm font-semibold text-white sm:text-base">
                                  {metrics.topTrack.track_title}
                                </p>

                                <p className="mt-1 text-xs text-gray-500">
                                  {formatNumber(metrics.topTrack.plays)} plays
                                </p>
                              </div>
                            </div>
                          </>
                        ) : (
                          <p className="mt-3 text-sm text-gray-500">
                            No track data available
                          </p>
                        )}
                      </div>
                    );
                  })}
                </ArtistGrid>
              </SectionCard>
            </>
          )}

          {/* Comparison summary */}
          {summary && (
            <section className="overflow-hidden rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/[0.12] via-[#101827] to-blue-500/[0.08]">
              <div className="border-b border-white/[0.06] p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                    <Award className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-white">
                      Comparison Summary
                    </h3>

                    <p className="text-xs text-gray-400">
                      Highlights from this head-to-head
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
                <div className="rounded-xl border border-white/[0.06] bg-[#080d19]/50 p-4">
                  <p className="text-xs text-gray-500">Largest Fanbase</p>

                  <p className="mt-1 font-semibold text-white">
                    {summary.fanbase.artist_name}
                  </p>

                  <p className="mt-1 text-sm text-violet-300">
                    {formatNumber(summary.fanbase.followers)} followers
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-[#080d19]/50 p-4">
                  <p className="text-xs text-gray-500">Most Plays</p>

                  <p className="mt-1 font-semibold text-white">
                    {summary.plays.artist_name}
                  </p>

                  <p className="mt-1 text-sm text-blue-300">
                    {formatNumber(summary.plays.total_plays)} plays
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-[#080d19]/50 p-4">
                  <p className="text-xs text-gray-500">Best Engagement</p>

                  <p className="mt-1 font-semibold text-white">
                    {summary.engagement.artist_name}
                  </p>

                  <p className="mt-1 text-sm text-emerald-300">
                    {calculateEngagement(
                      summary.engagement.total_plays,
                      summary.engagement.followers,
                    )}
                    x plays per follower
                  </p>
                </div>

                {tracks.length > 0 && (
                  <div className="rounded-xl border border-white/[0.06] bg-[#080d19]/50 p-4">
                    <p className="text-xs text-gray-500">Deepest Catalog</p>

                    <p className="mt-1 font-semibold text-white">
                      {summary.catalog.artist_name}
                    </p>

                    <p className="mt-1 text-sm text-amber-300">
                      {
                        calculateCatalogMetrics(summary.catalog.artist_name)
                          .totalTracks
                      }{" "}
                      tracks
                    </p>
                  </div>
                )}

                {tracks.length > 0 && (
                  <div className="rounded-xl border border-white/[0.06] bg-[#080d19]/50 p-4 sm:col-span-2">
                    <p className="text-xs text-gray-500">Fastest Growing</p>

                    <p className="mt-1 font-semibold text-white">
                      {summary.growth.artist_name}
                    </p>

                    <p className="mt-1 text-sm text-cyan-300">
                      {formatNumber(getGrowthRate(summary.growth))} followers
                      per month
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* One artist selected */}
      {selectedArtists.length === 1 && (
        <div className="rounded-2xl border border-dashed border-violet-500/20 bg-violet-500/[0.04] px-5 py-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
            <BarChart3 className="h-6 w-6" />
          </div>

          <h3 className="font-semibold text-white">Almost ready to compare</h3>

          <p className="mx-auto mt-1 max-w-sm text-sm text-gray-400">
            Add at least one more artist to see the head-to-head comparison.
          </p>
        </div>
      )}
    </div>
  );
};

export default ArtistComparisonTool;
