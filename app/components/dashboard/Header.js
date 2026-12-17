
import { Music, Calendar, RefreshCw, Activity } from "lucide-react";

export default function Header({ lastUpdated, onRefresh }) {
  const formattedDate = lastUpdated
    ? new Date(lastUpdated).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Not available";

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#080d19]/95 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8">
        <div className="min-h-[68px] sm:min-h-[76px] flex items-center justify-between gap-3">

          {/* Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">

            {/* Logo icon */}
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-violet-600 via-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-violet-900/25 relative overflow-hidden group">
              <Music className="w-5 h-5 sm:w-6 sm:h-6 text-white relative z-10 transition-transform duration-300 group-hover:scale-110" />

              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            </div>

            {/* Brand name and tagline */}
            <div className="min-w-0">
              <h1 className="text-[21px] sm:text-2xl font-extrabold tracking-tight leading-none text-white whitespace-nowrap">
                L-I-Bizzle
              </h1>

              <p className="hidden sm:block text-xs text-slate-400 mt-1.5 tracking-wide">
                Where Liberian Music Pops Off
                <span className="ml-1">🔥</span>
              </p>

              <p className="sm:hidden text-[10px] text-slate-400 mt-1 tracking-wide">
                Liberian Music Analytics
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">

            {/* Last updated - desktop */}
            <div className="hidden md:flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.04] px-3 py-2">
              <Calendar className="w-4 h-4 text-violet-400" />

              <div>
                <p className="text-[10px] text-slate-500 leading-none mb-1">
                  LAST UPDATED
                </p>
                <p className="text-xs text-slate-300 font-medium whitespace-nowrap">
                  {formattedDate}
                </p>
              </div>
            </div>

            {/* Refresh */}
            <button
              type="button"
              onClick={onRefresh}
              title="Refresh dashboard data"
              aria-label="Refresh dashboard data"
              className="w-11 h-11 flex items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-300 hover:text-white hover:bg-violet-500/15 hover:border-violet-400/30 active:scale-95 transition-all duration-200 group"
            >
              <RefreshCw className="w-[18px] h-[18px] group-hover:rotate-180 transition-transform duration-500" />
            </button>
          </div>
        </div>

        {/* Last updated - mobile */}
        <div className="md:hidden flex items-center gap-1.5 pb-2.5 -mt-0.5">
          <Activity className="w-3 h-3 text-emerald-400" />

          <span className="text-[10px] text-slate-500">
            Data updated:
          </span>

          <span className="text-[10px] text-slate-400 font-medium">
            {formattedDate}
          </span>
        </div>
      </div>
    </header>
  );
}

// Reusable Logo Component

export function Logo({ size = "md", showText = true, animated = true }) {
  const sizes = {
    sm: {
      container: "w-8 h-8",
      icon: "w-4 h-4",
      text: "text-base",
    },
    md: {
      container: "w-12 h-12",
      icon: "w-6 h-6",
      text: "text-2xl",
    },
    lg: {
      container: "w-16 h-16",
      icon: "w-8 h-8",
      text: "text-3xl",
    },
    xl: {
      container: "w-24 h-24",
      icon: "w-12 h-12",
      text: "text-5xl",
    },
  };

  const { container, icon, text } = sizes[size] || sizes.md;

  return (
    <div className="flex items-center gap-3">
      <div
        className={`${container} bg-gradient-to-br from-violet-600 via-purple-500 to-blue-500 rounded-xl flex items-center justify-center relative overflow-hidden ${
          animated ? "group" : ""
        }`}
      >
        <Music
          className={`${icon} text-white relative z-10 ${
            animated
              ? "group-hover:scale-110 transition-transform duration-300"
              : ""
          }`}
        />

        {animated && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
        )}
      </div>

      {showText && (
        <h1 className={`${text} font-extrabold tracking-tight text-white`}>
          L-I-Bizzle
        </h1>
      )}
    </div>
  );
}

// Reusable Brand Badge

export function BrandBadge({ variant = "default" }) {
  const variants = {
    default: "from-purple-600 via-pink-500 to-rose-400",
    hot: "from-orange-500 via-red-500 to-pink-500",
    cool: "from-blue-500 via-purple-500 to-pink-500",
    fresh: "from-green-500 via-emerald-500 to-cyan-500",
  };

  const gradient = variants[variant] || variants.default;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r ${gradient} text-white text-sm font-bold shadow-lg`}
    >
      <Music className="w-4 h-4" />
      <span>L-I-Bizzle</span>
    </div>
  );
}
