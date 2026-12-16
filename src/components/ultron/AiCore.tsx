"use client";

import type { CoreStatus, GeminiConnectionStatus } from "@/lib/ultron/types";

interface AiCoreProps {
  coreStatus: CoreStatus;
  geminiStatus: GeminiConnectionStatus;
  wakeAnimationEnabled: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isMuted: boolean;
  onQuickPulseMic: () => void;
  onStopSpeaking: () => void;
  onNavigateChat: () => void;
}

function getStateCopy(
  coreStatus: CoreStatus,
  geminiStatus: GeminiConnectionStatus,
): { badge: string; headline: string; detail: string } {
  switch (coreStatus) {
    case "listening":
      return {
        badge: "ULTRON ONLINE • LISTENING",
        headline: "Capturing Voice Stream",
        detail: "Browser SpeechRecognition active • Speak clearly into your microphone",
      };
    case "processing":
      return {
        badge: "ULTRON ONLINE • THINKING",
        headline: "Querying Gemini Intelligence",
        detail: "Waiting for response from server-side /api/chat route",
      };
    case "speaking":
      return {
        badge: "ULTRON ONLINE • SPEAKING",
        headline: "Delivering Voice Response",
        detail: "Browser speech synthesis active • Click Stop Speaking or Mic to interrupt",
      };
    case "muted":
      return {
        badge: "ULTRON ONLINE • MUTED",
        headline: "Audio Channel Silenced",
        detail: "Microphone capture and speech synthesis paused while muted",
      };
    case "online":
    default:
      return {
        badge: "ULTRON ONLINE",
        headline: "Aurora Neural Core Active",
        detail:
          geminiStatus === "connected"
            ? "Gemini chat connected via /api/chat • Other external slots pending"
            : "Gemini route staged (/api/chat) • Connection verified on first live reply",
      };
  }
}

export function AiCore({
  coreStatus,
  geminiStatus,
  wakeAnimationEnabled,
  isListening,
  isSpeaking,
  isMuted,
  onQuickPulseMic,
  onStopSpeaking,
  onNavigateChat,
}: AiCoreProps) {
  const copy = getStateCopy(coreStatus, geminiStatus);
  const animate = wakeAnimationEnabled;
  const isActiveAudio = (isListening || isSpeaking) && !isMuted;

  return (
    <section
      aria-label="ULTRON Central AI Core"
      className="glass-panel-aurora relative overflow-hidden rounded-3xl p-5 sm:p-6"
    >
      {/* Ambient Dual Aurora Backlight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 rounded-full blur-3xl transition-all duration-700 ${
          animate ? "animate-aurora-drift" : "-translate-x-1/2 -translate-y-1/2"
        } ${
          isMuted
            ? "bg-slate-600/15"
            : isActiveAudio
              ? "bg-gradient-to-tr from-violet-500/35 via-cyan-400/30 to-violet-400/25"
              : "bg-gradient-to-tr from-violet-600/25 via-cyan-400/18 to-indigo-500/20"
        }`}
      />

      <div className="relative flex flex-col items-center text-center">
        {/* Top Status Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-[#0B1020]/70 px-4 py-1.5 font-mono text-[11px] tracking-[0.2em] text-cyan-100 shadow-[0_0_20px_-8px_rgba(34,211,238,0.5)]">
          <span
            className={`h-2 w-2 rounded-full ${
              isMuted
                ? "bg-slate-500"
                : isListening
                  ? "bg-cyan-300 animate-ping"
                  : isSpeaking
                    ? "bg-violet-400 animate-pulse shadow-[0_0_12px_#8B5CF6]"
                    : "bg-cyan-400 shadow-[0_0_12px_#22D3EE]"
            }`}
            aria-hidden="true"
          />
          <span>{copy.badge}</span>
        </div>

        {/* Central Animated Aurora Core */}
        <div className="relative my-4 flex h-48 w-48 items-center justify-center sm:my-5 sm:h-56 sm:w-56">
          {/* Listening / Speaking Ripple Waves */}
          {animate && isActiveAudio && (
            <>
              <span
                aria-hidden="true"
                className="animate-core-ripple absolute inset-6 rounded-full border border-cyan-400/55"
              />
              <span
                aria-hidden="true"
                className="animate-core-ripple absolute inset-6 rounded-full border border-violet-400/40 [animation-delay:0.95s]"
              />
            </>
          )}

          {/* Outer Orbital SVG */}
          <svg
            viewBox="0 0 260 260"
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full ${
              animate
                ? coreStatus === "processing"
                  ? "animate-core-spin-fast"
                  : "animate-core-spin-slow"
                : ""
            }`}
          >
            <defs>
              <linearGradient id="auroraOuterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={isMuted ? "#64748B" : "#22D3EE"} stopOpacity="0.9" />
                <stop offset="50%" stopColor={isMuted ? "#475569" : "#8B5CF6"} stopOpacity="0.25" />
                <stop offset="100%" stopColor={isMuted ? "#64748B" : "#8B5CF6"} stopOpacity="0.9" />
              </linearGradient>
              <linearGradient id="auroraArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={isMuted ? "#64748B" : "#8B5CF6"} stopOpacity="0.7" />
                <stop offset="100%" stopColor={isMuted ? "#475569" : "#22D3EE"} stopOpacity="0.85" />
              </linearGradient>
            </defs>

            <circle
              cx="130"
              cy="130"
              r="120"
              fill="none"
              stroke="url(#auroraOuterGrad)"
              strokeWidth="1.5"
              strokeDasharray="16 10 42 10"
            />
            <circle
              cx="130"
              cy="130"
              r="105"
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="1"
              strokeDasharray="2 9"
            />
            <circle
              cx="130"
              cy="130"
              r="94"
              fill="none"
              stroke="url(#auroraArcGrad)"
              strokeWidth="1.25"
              strokeDasharray="64 36 22 36"
            />
          </svg>

          {/* Counter-Rotating Inner Lattice */}
          <svg
            viewBox="0 0 260 260"
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full ${
              animate ? "animate-core-spin-reverse" : ""
            }`}
          >
            <circle
              cx="130"
              cy="130"
              r="80"
              fill="none"
              stroke={isMuted ? "rgba(148,163,184,0.2)" : "rgba(139,92,246,0.45)"}
              strokeWidth="1.4"
              strokeDasharray="48 16 12 16"
            />
            <polygon
              points="130,58 192,94 192,166 130,202 68,166 68,94"
              fill="none"
              stroke={isMuted ? "rgba(148,163,184,0.12)" : "rgba(34,211,238,0.28)"}
              strokeWidth="1"
            />
          </svg>

          {/* Pulsing Aurora Nucleus */}
          <button
            type="button"
            onClick={isSpeaking ? onStopSpeaking : onQuickPulseMic}
            aria-label={
              isMuted
                ? "Core muted. Click to focus voice status."
                : isSpeaking
                  ? "Stop ULTRON speech playback"
                  : isListening
                    ? "Stop voice listening"
                    : "Activate voice listening"
            }
            className={`group relative flex h-32 w-32 items-center justify-center rounded-full border transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:h-36 sm:w-36 ${
              isMuted
                ? "border-slate-600/60 bg-[#111A2E]/95 shadow-inner"
                : isActiveAudio
                  ? "scale-105 border-cyan-300/80 bg-gradient-to-b from-violet-950/90 via-[#151F35] to-[#0B1020] shadow-[0_0_64px_-6px_rgba(34,211,238,0.75),0_0_40px_-8px_rgba(139,92,246,0.65)]"
                  : "border-violet-400/45 bg-gradient-to-b from-[#1a2542] via-[#111A2E] to-[#0B1020] shadow-[0_0_52px_-10px_rgba(139,92,246,0.6),0_0_32px_-12px_rgba(34,211,238,0.45)] hover:scale-[1.03] hover:border-cyan-400/65"
            } ${animate ? "animate-core-breathe" : ""}`}
          >
            <span
              aria-hidden="true"
              className={`absolute inset-2.5 rounded-full border ${
                isMuted ? "border-slate-700/70" : "border-cyan-400/35"
              }`}
            />
            <span
              aria-hidden="true"
              className={`absolute inset-5 rounded-full border ${
                isMuted ? "border-slate-700/40" : "border-violet-400/25"
              }`}
            />
            <div className="relative flex flex-col items-center">
              <span
                className={`h-4 w-4 rounded-full transition-all ${
                  isMuted
                    ? "bg-slate-500"
                    : "bg-gradient-to-tr from-violet-400 to-cyan-300 shadow-[0_0_20px_5px_rgba(34,211,238,0.65)]"
                }`}
              />
              <span className="mt-2.5 font-mono text-[11px] font-semibold tracking-[0.26em] text-[#F1F5F9]">
                ULTRON
              </span>
              <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-cyan-300/85">
                {isMuted
                  ? "MUTED"
                  : isSpeaking
                    ? "SPEAKING"
                    : isListening
                      ? "ACTIVE"
                      : "AURORA"}
              </span>
            </div>
          </button>
        </div>

        {/* Core Copy & Controls */}
        <h2 className="text-lg font-semibold tracking-tight text-[#F1F5F9] sm:text-xl">
          {copy.headline}
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
          {copy.detail}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {isSpeaking ? (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="rounded-xl border border-violet-400/45 bg-gradient-to-r from-violet-600/90 to-indigo-500/85 px-4.5 py-2.5 text-xs font-semibold tracking-wide text-white shadow-[0_10px_28px_-10px_rgba(139,92,246,0.65)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Stop Speaking
            </button>
          ) : (
            <button
              type="button"
              onClick={onQuickPulseMic}
              className="rounded-xl border border-cyan-400/35 bg-gradient-to-r from-violet-600/85 to-cyan-500/80 px-4.5 py-2.5 text-xs font-semibold tracking-wide text-white shadow-[0_10px_28px_-10px_rgba(34,211,238,0.55)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {isListening ? "Stop Listening" : isMuted ? "Voice Paused (Muted)" : "Engage Voice Input"}
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateChat}
            className="rounded-xl border border-slate-400/20 bg-[#151F35]/90 px-4.5 py-2.5 text-xs font-medium text-[#F1F5F9] transition-all hover:border-violet-400/40 hover:bg-[#1a2742] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Open AI Chat
          </button>
        </div>
      </div>
    </section>
  );
}
