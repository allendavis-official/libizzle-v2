import {
  Users,
  Play,
  Music,
  Headphones,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { formatNumber } from "../../lib/utils";

export default function ArtistStats({ artist, tracks, insights }) {
  const statCards = [
    {
      label: "Followers",
      value: formatNumber(artist.followers),
      icon: Users,
      color: "text-blue-400",
      iconBg: "bg-blue-500/10",
      border: "border-blue-500/15",
      note:
        insights && insights.vsMarket !== 0
          ? `${insights.vsMarket > 0 ? "+" : ""}${insights.vsMarket}% vs market`
          : null,
      noteColor:
        insights?.vsMarket > 0 ? "text-emerald-400" : "text-orange-400",
      noteIcon: insights?.vsMarket > 0 ? TrendingUp : TrendingDown,
    },
    {
      label: "Total Plays",
      value: formatNumber(artist.total_plays),
      icon: Play,
      color: "text-violet-400",
      iconBg: "bg-violet-500/10",
      border: "border-violet-500/15",
      note: insights ? `${insights.engagement}x engagement` : null,
      noteColor: "text-slate-400",
    },
    {
      label: "Tracks",
      value: tracks.length,
      icon: Music,
      color: "text-amber-400",
      iconBg: "bg-amber-500/10",
      border: "border-amber-500/15",
      note: insights
        ? `${formatNumber(insights.avgTrackPlays)} avg plays`
        : null,
      noteColor: "text-slate-400",
    },
    {
      label: "Monthly Listeners",
      value: formatNumber(artist.monthly_listeners),
      icon: Headphones,
      color: "text-emerald-400",
      iconBg: "bg-emerald-500/10",
      border: "border-emerald-500/15",
      note: "Monthly audience",
      noteColor: "text-slate-400",
    },
  ];

  return (
    <section>
      <div className="mb-3">
        <h2 className="text-sm font-bold text-white sm:text-base">
          Artist at a glance
        </h2>
        <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
          Key performance metrics
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          const NoteIcon = stat.noteIcon;

          return (
            <div
              key={stat.label}
              className={`dashboard-card relative min-w-0 overflow-hidden rounded-xl border ${stat.border} bg-gradient-to-br from-white/[0.035] to-[#101827] p-3.5 sm:p-5`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[11px] font-medium text-slate-400 sm:text-xs">
                  {stat.label}
                </p>

                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${stat.iconBg}`}
                >
                  <Icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </div>

              <p className="mt-3 truncate text-2xl font-extrabold tracking-tight text-white sm:mt-4 sm:text-3xl">
                {stat.value}
              </p>

              <div className="mt-2 min-h-4">
                {stat.note && (
                  <p
                    className={`flex items-center gap-1 text-[10px] sm:text-xs ${stat.noteColor}`}
                  >
                    {NoteIcon && <NoteIcon className="h-3 w-3 shrink-0" />}
                    <span className="truncate">{stat.note}</span>
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
