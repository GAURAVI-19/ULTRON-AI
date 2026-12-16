"use client";

import type { ComponentType, SVGProps } from "react";
import type { GeminiConnectionStatus, NavSection } from "@/lib/ultron/types";
import {
  IconChat,
  IconClose,
  IconDashboard,
  IconIntegrations,
  IconMemory,
  IconMic,
  IconSettings,
  UltronMark,
} from "./icons";

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  geminiStatus: GeminiConnectionStatus;
  connectedServicesCount: number;
  totalServicesCount: number;
}

interface NavItem {
  id: NavSection;
  label: string;
  hint: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", hint: "Command Overview", icon: IconDashboard },
  { id: "chat", label: "AI Chat", hint: "Gemini /api/chat", icon: IconChat },
  { id: "voice", label: "Voice Assistant", hint: "Browser Audio", icon: IconMic },
  { id: "memory", label: "Memory", hint: "Persistent Store", icon: IconMemory },
  { id: "integrations", label: "Integrations", hint: "Adapter Slots", icon: IconIntegrations },
  { id: "settings", label: "Settings", hint: "Preferences", icon: IconSettings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  geminiStatus,
  connectedServicesCount,
  totalServicesCount,
}: SidebarProps) {
  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-5 pb-16">
      <div>
        {/* Brand Header */}
        <div className="mb-7 flex items-center justify-between px-1.5 pt-1">
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/30 bg-gradient-to-br from-violet-500/20 via-[#151F35] to-cyan-400/15 text-slate-100 shadow-[0_0_28px_-8px_rgba(139,92,246,0.55)]">
              <UltronMark className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold tracking-[0.22em] text-[#F1F5F9]">
                  ULTRON
                </span>
                <span className="rounded-md border border-cyan-400/25 bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-cyan-300">
                  OS
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#94A3B8]">Personal AI Shell</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 lg:hidden"
          >
            <IconClose className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-2.5 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
          Navigation
        </p>

        {/* Navigation Links */}
        <nav aria-label="Primary navigation" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isActive
                    ? "border border-violet-400/30 bg-gradient-to-r from-violet-500/20 via-[#151F35] to-cyan-400/10 text-[#F1F5F9] shadow-[0_10px_28px_-14px_rgba(139,92,246,0.65)]"
                    : "border border-transparent text-[#94A3B8] hover:border-slate-400/15 hover:bg-[#151F35]/65 hover:text-[#F1F5F9]"
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2.5 bottom-2.5 w-0.5 rounded-full bg-gradient-to-b from-cyan-400 to-violet-500"
                  />
                )}
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    isActive
                      ? "border-cyan-400/30 bg-gradient-to-br from-violet-500/25 to-cyan-400/20 text-cyan-300"
                      : "border-white/[0.06] bg-[#0B1020]/60 text-[#94A3B8] group-hover:border-violet-400/25 group-hover:text-cyan-200"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.label}</span>
                  <span className="block truncate text-[11px] text-slate-400/80">
                    {item.hint}
                  </span>
                </span>
                {isActive && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22D3EE]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Architecture Status Card */}
      <div className="mt-6 rounded-2xl border border-slate-400/15 bg-[#151F35]/75 p-4 shadow-inner">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#94A3B8]">
            Runtime Mode
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
              geminiStatus === "connected"
                ? "border-cyan-400/30 bg-cyan-400/15 text-cyan-200"
                : "border-violet-400/25 bg-violet-500/10 text-violet-200"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
            {geminiStatus === "connected" ? "GEMINI LIVE" : "STANDBY"}
          </span>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-[#F1F5F9]/90">
          External APIs: {connectedServicesCount}/{totalServicesCount} connected.
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
          {geminiStatus === "connected"
            ? "Memory & Gemini active; ElevenLabs, Calendar & YouTube pending."
            : "Memory active; staged for Gemini, ElevenLabs, Calendar & YouTube."}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-slate-400/10 bg-[#111A2E]/85 backdrop-blur-2xl lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile & Tablet Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          onClick={onCloseMobile}
          className={`absolute inset-0 bg-[#070B16]/80 backdrop-blur-sm transition-opacity duration-300 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="ULTRON navigation drawer"
          className={`relative h-full w-72 max-w-[85vw] border-r border-slate-400/15 bg-[#111A2E] shadow-2xl transition-transform duration-300 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {navContent}
        </aside>
      </div>
    </>
  );
}
