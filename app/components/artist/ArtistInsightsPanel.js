"use client";

import { Zap, Target, Award, TrendingUp, Music, Calendar } from "lucide-react";

import {
  formatNumber,
  calculateTenure,
  getTenureInsight,
} from "../../lib/utils";

import { getInsightText } from "../../lib/artistPageUtils";

export default function ArtistInsightsPanel({ artist, insights }) {
  if (!insights) return null;

  const insightCards = [
    {
      title: "Engagement Quality",
      icon: Target,
      color: "text-emerald-400",
      iconBg: "bg-emerald-500/10",
      border: "border-emerald-500/15",
      content: getInsightText(
        "engagement",
        insights.engagement,
        artist.artist_name,
      ),
    },
    {
      title: "Catalog Consistency",
      icon: Award,
      color: "text-violet-400",
      iconBg: "bg-violet-500/10",
      border: "border-violet-500/15",
      content: getInsightText(
        "consistency",
        insights.consistency,
        artist.artist_name,
      ),
    },
    {
      title: "Market Position",
      icon: TrendingUp,
      color: "text-blue-400",
      iconBg: "bg-blue-500/10",
      border: "border-blue-500/15",
      content: getInsightText(
        "marketPosition",
        insights.vsMarket,
        artist.artist_name,
      ),
    },
  ];

  const tenure =
    artist.member_since && artist.member_since !== "N/A"
      ? calculateTenure(artist.member_since)
      : null;

  const tenureInsight = tenure
    ? getTenureInsight(tenure, artist.followers, artist.total_plays)
    : null;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-violet-500/15 bg-gradient-to-br from-violet-500/[0.07] via-[#101827] to-blue-500/[0.06] p-4 shadow-xl shadow-black/10 sm:p-6">
      {/* Subtle background accents */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-violet-500/[0.06] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-blue-500/[0.06] blur-3xl" />

      <div className="relative">
        {/* Section heading */}
        <div className="mb-5 flex items-center gap-3 sm:mb-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/15 bg-amber-400/10">
            <Zap className="h-5 w-5 text-amber-400" />
          </div>

          <div>
            <h2 className="text-base font-bold tracking-tight text-white sm:text-lg">
              AI Insights
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
              Performance analysis and artist intelligence
            </p>
          </div>
        </div>

        {/* Insight cards */}
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
          {insightCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className={`min-w-0 rounded-xl border ${item.border} bg-[#0b1220]/70 p-4 transition-colors hover:bg-[#111c2e]/80`}
              >
                <div className="mb-3 flex items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.iconBg}`}
                  >
                    <Icon className={`h-4 w-4 ${item.color}`} />
                  </div>

                  <h3 className="text-sm font-semibold text-slate-200">
                    {item.title}
                  </h3>
                </div>

                <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
                  {item.content}
                </p>
              </div>
            );
          })}

          {/* Biggest Hit */}
          <div className="min-w-0 rounded-xl border border-amber-500/15 bg-[#0b1220]/70 p-4 transition-colors hover:bg-[#111c2e]/80">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
                <Music className="h-4 w-4 text-amber-400" />
              </div>

              <h3 className="text-sm font-semibold text-slate-200">
                Biggest Hit
              </h3>
            </div>

            {insights.topTrack ? (
              <div>
                <p className="truncate text-sm font-bold text-white sm:text-base">
                  {insights.topTrack.track_title}
                </p>

                <p className="mt-1 text-xs font-medium text-amber-300">
                  {formatNumber(insights.topTrack.plays)} plays
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  {(
                    (parseInt(insights.topTrack.plays) /
                      insights.avgTrackPlays -
                      1) *
                    100
                  ).toFixed(0)}
                  % above average
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No track data available</p>
            )}
          </div>

          {/* Platform Tenure */}
          {tenureInsight && (
            <div className="rounded-xl border border-cyan-500/15 bg-[#0b1220]/70 p-4 md:col-span-2">
              <div className="mb-3 flex flex-wrap items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10">
                  <Calendar className="h-4 w-4 text-cyan-400" />
                </div>

                <h3 className="text-sm font-semibold text-slate-200">
                  Platform Tenure
                </h3>

                <span
                  className={`rounded-full border border-white/[0.06] bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold ${tenureInsight.color}`}
                >
                  {tenureInsight.category}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
                {tenureInsight.insight}
              </p>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/[0.06] pt-3 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                  {artist.member_since}
                </span>

                <span className="flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                  {formatNumber(tenureInsight.followersPerMonth)}/mo
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
