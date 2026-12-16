"use client";

import type {
  GeminiConnectionStatus,
  MemoryPersistenceStatus,
  VoiceStatus,
} from "@/lib/ultron/types";
import { IconIntegrations, IconMemory, IconMic, UltronMark } from "./icons";

interface SystemOverviewCardsProps {
  geminiStatus: GeminiConnectionStatus;
  voiceStatus: VoiceStatus;
  isMuted: boolean;
  memoryCount: number;
  memoryStatus: MemoryPersistenceStatus;
  connectedServicesCount: number;
  totalServicesCount: number;
  compactMetrics: boolean;
}

const VOICE_BADGE_MAP: Record<VoiceStatus, { label: string; tone: string }> = {
  idle: {
    label: "Standby",
    tone: "text-cyan-200 border-cyan-400/25 bg-cyan-400/10",
  },
  listening: {
    label: "Listening",
    tone: "text-cyan-100 border-cyan-300/45 bg-gradient-to-r from-violet-500/25 to-cyan-400/25",
  },
  processing: {
    label: "Thinking",
    tone: "text-violet-200 border-violet-400/35 bg-violet-500/15",
  },
  speaking: {
    label: "Speaking",
    tone: "text-cyan-100 border-violet-400/45 bg-gradient-to-r from-violet-500/25 to-cyan-400/25",
  },
  muted: {
    label: "Muted",
    tone: "text-amber-200 border-amber-400/30 bg-amber-400/10",
  },
  unsupported: {
    label: "Fallback",
    tone: "text-[#94A3B8] border-slate-500/30 bg-[#111A2E]/80",
  },
  error: {
    label: "Attention",
    tone: "text-amber-200 border-amber-400/35 bg-amber-400/10",
  },
};

export function SystemOverviewCards({
  geminiStatus,
  voiceStatus,
  isMuted,
  memoryCount,
  memoryStatus,
  connectedServicesCount,
  totalServicesCount,
  compactMetrics,
}: SystemOverviewCardsProps) {
  const voiceBadge = VOICE_BADGE_MAP[voiceStatus];

  return (
    <section
      aria-label="System overview metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* AI Status */}
      <article className="glass-panel rounded-2xl p-4 sm:p-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-400/35">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15 text-cyan-300">
            <UltronMark className="h-4.5 w-4.5" />
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
              geminiStatus === "connected"
                ? "border-cyan-400/35 bg-cyan-400/15 text-cyan-200"
                : geminiStatus === "error"
                  ? "border-amber-400/35 bg-amber-400/10 text-amber-200"
                  : "border-violet-400/30 bg-violet-500/15 text-violet-200"
            }`}
          >
            {geminiStatus === "connected"
              ? "Gemini Live"
              : geminiStatus === "error"
                ? "API Error"
                : "Unverified"}
          </span>
        </div>
        <h3 className="mt-3 text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
          AI Status
        </h3>
        <p className="mt-0.5 text-base font-semibold text-[#F1F5F9] sm:text-lg">
          {geminiStatus === "connected"
            ? "Gemini Active"
            : geminiStatus === "error"
              ? "Check Server API"
              : "Gemini Staged"}
        </p>
        {!compactMetrics && (
          <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
            {geminiStatus === "connected"
              ? "Verified via server /api/chat route"
              : geminiStatus === "error"
                ? "Last /api/chat request failed"
                : "Awaiting first /api/chat verification"}
          </p>
        )}
      </article>

      {/* Voice Status */}
      <article className="glass-panel rounded-2xl p-4 sm:p-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/35">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
            <IconMic className="h-4 w-4" />
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${voiceBadge.tone}`}
          >
            {voiceBadge.label}
          </span>
        </div>
        <h3 className="mt-3 text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
          Voice Status
        </h3>
        <p className="mt-0.5 text-base font-semibold text-[#F1F5F9] sm:text-lg">
          {isMuted
            ? "Output Muted"
            : voiceStatus === "speaking"
              ? "Speaking Aloud"
              : voiceStatus === "listening"
                ? "Mic Active"
                : voiceStatus === "processing"
                  ? "Thinking"
                  : "Browser Audio"}
        </p>
        {!compactMetrics && (
          <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
            ElevenLabs not connected • Web Speech API
          </p>
        )}
      </article>

      {/* Memory */}
      <article className="glass-panel rounded-2xl p-4 sm:p-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-400/35">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-400/20 bg-[#111A2E]/90 text-violet-300">
            <IconMemory className="h-4 w-4" />
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
              memoryStatus === "error"
                ? "border-amber-400/35 bg-amber-400/10 text-amber-200"
                : memoryStatus === "loading" || memoryStatus === "saving"
                  ? "border-violet-400/30 bg-violet-500/15 text-violet-200"
                  : "border-cyan-400/30 bg-cyan-400/10 text-cyan-200"
            }`}
          >
            {memoryStatus === "error"
              ? "Error"
              : memoryStatus === "loading"
                ? "Loading"
                : memoryStatus === "saving"
                  ? "Saving"
                  : "Persistent"}
          </span>
        </div>
        <h3 className="mt-3 text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
          Memory
        </h3>
        <p className="mt-0.5 text-base font-semibold tabular-nums text-[#F1F5F9] sm:text-lg">
          {memoryCount} {memoryCount === 1 ? "Entry" : "Entries"}
        </p>
        {!compactMetrics && (
          <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
            {memoryStatus === "error"
              ? "Persistent store check failed"
              : "Server-side JSON store (local dev)"}
          </p>
        )}
      </article>

      {/* Connected Services */}
      <article className="glass-panel rounded-2xl p-4 sm:p-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/35">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-400/20 bg-[#111A2E]/90 text-cyan-300">
            <IconIntegrations className="h-4 w-4" />
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
              connectedServicesCount > 0
                ? "border-cyan-400/30 bg-cyan-400/10 text-cyan-200"
                : "border-slate-500/30 bg-[#111A2E]/90 text-[#94A3B8]"
            }`}
          >
            {connectedServicesCount > 0 ? "Partial" : "Not Verified"}
          </span>
        </div>
        <h3 className="mt-3 text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
          Connected Services
        </h3>
        <p className="mt-0.5 text-base font-semibold tabular-nums text-[#F1F5F9] sm:text-lg">
          {connectedServicesCount} / {totalServicesCount} Active
        </p>
        {!compactMetrics && (
          <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
            Gemini, ElevenLabs, Calendar, YouTube pending
          </p>
        )}
      </article>
    </section>
  );
}
