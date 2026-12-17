"use client";

import { ArrowLeft, ExternalLink, BadgeCheck } from "lucide-react";
import ArtistAvatar from "../shared/ArtistAvatar";

export default function ArtistHeader({ artist, onBack }) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#080d19]/90 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-5 sm:py-4">
        {/* Navigation */}
        <div className="mb-4">
          <button
            type="button"
            onClick={onBack}
            className="group inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs font-medium text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span>Back to Dashboard</span>
          </button>
        </div>

        {/* Artist Identity */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <div className="shrink-0 rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-blue-500/10 p-1 shadow-lg shadow-violet-950/20">
              <ArtistAvatar
                name={artist.artist_name}
                imageUrl={artist.profile_image}
                size="2xl"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="break-words text-xl font-extrabold tracking-tight text-white sm:text-2xl lg:text-3xl">
                  {artist.artist_name}
                </h1>

                <BadgeCheck className="h-5 w-5 shrink-0 text-violet-400" />
              </div>

              <p className="mt-1 text-xs font-medium text-slate-400 sm:text-sm">
                Artist Analytics
                <span className="mx-2 text-slate-600">•</span>
                <span className="text-violet-300">Liberian Music</span>
              </p>
            </div>
          </div>

          {/* Audiomack Link */}
          {artist.url && (
            <a
              href={artist.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-300 transition-all hover:border-violet-400/40 hover:bg-violet-500/15 hover:text-violet-200 sm:w-auto sm:px-5"
            >
              View on Audiomack
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
