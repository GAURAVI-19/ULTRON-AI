"use client";

import type { CoreStatus, NavSection } from "@/lib/ultron/types";
import { IconMenu, IconVolume, IconVolumeOff } from "./icons";

interface HeaderProps {
  activeSection: NavSection;
  coreStatus: CoreStatus;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenMobileMenu: () => void;
  greeting: string;
  formattedDate: string;
  formattedTime: string;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: "Command Center",
  chat: "AI Chat Console",
  voice: "Voice Assistant",
  memory: "Persistent Memory",
  integrations: "Service Integrations",
  settings: "System Settings",
};

const CORE_STATUS_LABELS: Record<CoreStatus, string> = {
  online: "ULTRON ONLINE",
  listening: "LISTENING",
  processing: "PROCESSING",
  speaking: "SPEAKING",
  muted: "AUDIO MUTED",
};

export function Header({
  activeSection,
  coreStatus,
  isMuted,
  onToggleMute,
  onOpenMobileMenu,
  greeting,
  formattedDate,
  formattedTime,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-400/10 bg-[#111A2E]/80 px-4 py-4 backdrop-blur-2xl sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-400/15 bg-[#151F35]/90 text-[#94A3B8] transition-all hover:border-cyan-400/40 hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 lg:hidden"
          >
            <IconMenu className="h-5 w-5" />
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-base font-semibold tracking-tight text-[#F1F5F9] sm:text-lg">
                {greeting}, Commander
              </h1>
              <span className="hidden text-slate-600 sm:inline">/</span>
              <span className="hidden rounded-md border border-violet-400/25 bg-violet-500/10 px-2 py-0.5 font-mono text-[11px] uppercase tracking-widest text-violet-200 sm:inline">
                {SECTION_TITLES[activeSection]}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs text-[#94A3B8]">
              <span>{formattedDate}</span>
              {formattedTime ? (
                <>
                  <span className="mx-2 text-slate-600">•</span>
                  <span className="tabular-nums text-cyan-300/95">{formattedTime}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={isMuted}
            aria-label={isMuted ? "Unmute assistant audio" : "Mute assistant audio"}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              isMuted
                ? "border-amber-400/35 bg-amber-400/10 text-amber-200 hover:bg-amber-400/15"
                : "border-slate-400/15 bg-[#151F35]/85 text-[#F1F5F9] hover:border-cyan-400/35 hover:bg-[#1a2742]"
            }`}
          >
            {isMuted ? (
              <IconVolumeOff className="h-4 w-4 text-amber-300" />
            ) : (
              <IconVolume className="h-4 w-4 text-cyan-400" />
            )}
            <span className="hidden sm:inline">{isMuted ? "Muted" : "Audio Active"}</span>
          </button>

          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-[11px] tracking-[0.14em] transition-colors ${
              coreStatus === "muted"
                ? "border-slate-500/30 bg-[#151F35]/80 text-[#94A3B8]"
                : "border-cyan-400/30 bg-gradient-to-r from-violet-500/15 to-cyan-400/15 text-cyan-100 shadow-[0_0_24px_-10px_rgba(34,211,238,0.65)]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                coreStatus === "muted"
                  ? "bg-slate-500"
                  : coreStatus === "listening"
                    ? "bg-cyan-300 animate-ping"
                    : coreStatus === "speaking"
                      ? "bg-violet-400 animate-pulse shadow-[0_0_12px_#8B5CF6]"
                      : "bg-cyan-400 shadow-[0_0_10px_#22D3EE]"
              }`}
              aria-hidden="true"
            />
            <span>{CORE_STATUS_LABELS[coreStatus]}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
