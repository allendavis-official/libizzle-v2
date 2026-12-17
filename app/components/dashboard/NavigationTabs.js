
import {
  Home,
  Users,
  Music,
  GitCompare,
  BarChart3,
  TrendingUp,
} from "lucide-react";

export default function NavigationTabs({
  activeTab,
  setActiveTab,
  trackCount,
}) {
  const tabs = [
    {
      id: "overview",
      label: "Overview",
      mobileLabel: "Home",
      icon: Home,
    },
    {
      id: "artists",
      label: "Artists",
      mobileLabel: "Artists",
      icon: Users,
    },
    {
      id: "tracks",
      label: "Hot Tracks",
      mobileLabel: "Hot",
      icon: Music,
      count: trackCount,
    },
    {
      id: "compare",
      label: "Compare Artists",
      mobileLabel: "Artist vs",
      icon: GitCompare,
    },
    {
      id: "comparetracks",
      label: "Compare Tracks",
      mobileLabel: "Track vs",
      icon: Music,
    },
    {
      id: "market",
      label: "Market Intel",
      mobileLabel: "Market",
      icon: BarChart3,
    },
    {
      id: "predictions",
      label: "Predictions",
      mobileLabel: "Predict",
      icon: TrendingUp,
    },
  ];

  return (
    <nav
      aria-label="Dashboard sections"
      className="sticky top-[100px] md:top-[76px] z-40 border-b border-white/[0.07] bg-[#0b1220]/95 backdrop-blur-xl"
    >
      <div className="mx-auto max-w-7xl">
        <div className="scrollbar-hide flex items-stretch gap-1 overflow-x-auto overscroll-x-contain px-3 sm:px-5 lg:px-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={isActive ? "page" : undefined}
                aria-label={
                  tab.count !== undefined
                    ? `${tab.label}, ${tab.count} tracks`
                    : tab.label
                }
                className={`
                  relative flex min-h-[54px] shrink-0 items-center justify-center
                  gap-1.5 px-3 text-xs font-medium transition-all duration-200
                  sm:min-h-[58px] sm:gap-2 sm:px-4 sm:text-sm
                  ${
                    isActive
                      ? "text-white"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                  }
                `}
              >
                <Icon
                  className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                    isActive ? "text-violet-300" : "text-slate-500"
                  }`}
                />

                <span className="whitespace-nowrap sm:hidden">
                  {tab.mobileLabel}
                </span>

                <span className="hidden whitespace-nowrap sm:inline">
                  {tab.label}
                </span>

                {tab.count !== undefined && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      isActive
                        ? "bg-violet-500/20 text-violet-200"
                        : "bg-white/[0.06] text-slate-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}

                {isActive && (
                  <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-violet-500 to-blue-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
