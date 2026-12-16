"use client";

import type { VoiceStatus } from "@/lib/ultron/types";
import { IconAlert, IconMic, IconMicOff, IconVolume, IconVolumeOff } from "./icons";

interface VoiceAssistantPanelProps {
  voiceStatus: VoiceStatus;
  speechSupported: boolean;
  ttsSupported: boolean;
  isMuted: boolean;
  isSpeaking: boolean;
  continuousConversation: boolean;
  speechReadoutEnabled: boolean;
  interimTranscript: string;
  lastTranscript: string;
  spokenPreview: string;
  voiceError: string | null;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onToggleMute: () => void;
  onToggleContinuous: () => void;
  onSimulateVoicePrompt: (samplePrompt: string) => void;
}

const SAMPLE_VOICE_PROMPTS = [
  "What is in my persistent memory?",
  "Summarize my active goals",
  "Give me a concise status check",
];

const EQ_HEIGHTS = ["h-4", "h-7", "h-5", "h-8", "h-6", "h-7", "h-4"];

export function VoiceAssistantPanel({
  voiceStatus,
  speechSupported,
  ttsSupported,
  isMuted,
  isSpeaking,
  continuousConversation,
  speechReadoutEnabled,
  interimTranscript,
  lastTranscript,
  spokenPreview,
  voiceError,
  onToggleListening,
  onStopSpeaking,
  onToggleMute,
  onToggleContinuous,
  onSimulateVoicePrompt,
}: VoiceAssistantPanelProps) {
  const isListening = voiceStatus === "listening";
  const isThinking = voiceStatus === "processing";

  return (
    <section
      aria-label="Voice Assistant Controls"
      className="glass-panel flex flex-col justify-between rounded-3xl p-5 sm:p-6"
    >
      <div>
        {/* Panel Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-[#F1F5F9]">
              Voice Assistant
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              {speechSupported
                ? "Voice Intelligence 2.0 • STT + Chunked TTS"
                : "SpeechRecognition unavailable — fallback active"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleContinuous}
              disabled={!speechSupported}
              aria-pressed={continuousConversation}
              aria-label="Toggle continuous voice conversation"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-45 ${
                continuousConversation
                  ? "border-violet-400/45 bg-violet-500/20 text-violet-100"
                  : "border-slate-400/20 bg-[#111A2E]/90 text-[#94A3B8] hover:border-slate-300/35 hover:text-[#F1F5F9]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  continuousConversation ? "bg-cyan-300" : "bg-slate-500"
                }`}
              />
              <span>Continuous</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={isMuted}
              aria-label={isMuted ? "Unmute voice assistant" : "Mute voice assistant"}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isMuted
                  ? "border-amber-400/35 bg-amber-400/10 text-amber-200 hover:bg-amber-400/15"
                  : "border-slate-400/20 bg-[#111A2E]/90 text-[#F1F5F9] hover:border-cyan-400/40"
              }`}
            >
              {isMuted ? (
                <IconVolumeOff className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <IconVolume className="h-3.5 w-3.5 text-cyan-400" />
              )}
              <span>{isMuted ? "Unmute" : "Mute"}</span>
            </button>
          </div>
        </div>

        {/* Interactive Microphone & Speaking Chamber */}
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-slate-400/15 bg-[#0B1020]/75 px-4 py-6">
          <div className="relative flex items-center justify-center">
            {(isListening || isSpeaking) && !isMuted && (
              <span
                aria-hidden="true"
                className={`animate-core-ripple absolute h-20 w-20 rounded-full border ${
                  isSpeaking ? "border-violet-400/65" : "border-cyan-400/60"
                }`}
              />
            )}

            <button
              type="button"
              onClick={onToggleListening}
              disabled={!speechSupported || isMuted || isThinking}
              aria-pressed={isListening}
              aria-label={
                !speechSupported
                  ? "Microphone speech recognition unsupported in this browser"
                  : isMuted
                    ? "Unmute audio to enable microphone listening"
                    : isThinking
                      ? "Waiting for Gemini response"
                      : isSpeaking
                        ? "Interrupt speech and start listening"
                        : isListening
                          ? "Stop listening"
                          : "Start listening"
              }
              className={`relative flex h-16 w-16 items-center justify-center rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-45 ${
                isListening
                  ? "border-cyan-300 bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-[0_0_34px_rgba(34,211,238,0.65)]"
                  : isSpeaking
                    ? "border-violet-300 bg-gradient-to-br from-indigo-600 to-violet-500 text-white shadow-[0_0_34px_rgba(139,92,246,0.65)]"
                    : "border-violet-400/35 bg-[#151F35] text-cyan-300 shadow-[0_10px_28px_-12px_rgba(139,92,246,0.55)] hover:border-cyan-400/60 hover:bg-[#1a2742]"
              }`}
            >
              {isMuted || !speechSupported ? (
                <IconMicOff className="h-6 w-6" />
              ) : (
                <IconMic className="h-6 w-6" />
              )}
            </button>
          </div>

          {/* Equalizer / Speaking Waveform */}
          <div
            className="mt-4 flex h-8 items-end justify-center gap-1.5"
            aria-hidden="true"
          >
            {EQ_HEIGHTS.map((heightClass, index) => (
              <span
                key={heightClass + index}
                style={{ animationDelay: `${index * 90}ms` }}
                className={`w-1 rounded-full transition-all duration-300 ${
                  isListening && !isMuted
                    ? `${heightClass} animate-eq-bar bg-gradient-to-t from-violet-500 to-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.7)]`
                    : isSpeaking && !isMuted
                      ? `${heightClass} animate-eq-speaking bg-gradient-to-t from-cyan-400 to-violet-400 shadow-[0_0_10px_rgba(139,92,246,0.7)]`
                      : isThinking
                        ? "h-2.5 animate-pulse bg-violet-400/70"
                        : "h-1.5 bg-slate-700"
                }`}
              />
            ))}
          </div>

          <p
            role="status"
            aria-live="polite"
            className="mt-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#F1F5F9]/90"
          >
            {isMuted
              ? "Audio Muted"
              : !speechSupported
                ? "Speech API Unsupported"
                : isSpeaking
                  ? "ULTRON Speaking..."
                  : isThinking
                    ? "Thinking — Querying Gemini..."
                    : isListening
                      ? "Listening for Speech..."
                      : "Idle — Click Mic to Speak"}
          </p>

          {isSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="mt-3 rounded-xl border border-violet-400/45 bg-violet-500/20 px-3.5 py-1.5 text-xs font-medium text-violet-100 transition-colors hover:bg-violet-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Stop Speaking
            </button>
          )}
        </div>

        {/* Error / Permission Notice */}
        {voiceError && (
          <div
            role="alert"
            className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-400/10 p-3 text-xs text-amber-200"
          >
            <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{voiceError}</span>
          </div>
        )}

        {/* Transcript / Speech Buffer */}
        <div className="mt-3.5 rounded-2xl border border-slate-400/15 bg-[#111A2E]/70 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              {isSpeaking ? "Active Speech Output" : "Transcript Buffer"}
            </span>
            <span className="font-mono text-[10px] text-cyan-300/80">
              {isSpeaking
                ? "Speaking"
                : interimTranscript
                  ? "Live"
                  : lastTranscript
                    ? "Captured"
                    : ttsSupported
                      ? speechReadoutEnabled
                        ? "TTS Ready"
                        : "TTS Off"
                      : "TTS Unavailable"}
            </span>
          </div>
          <p className="mt-1.5 min-h-[2.25rem] line-clamp-3 text-xs leading-relaxed text-[#F1F5F9]/85">
            {isSpeaking && spokenPreview
              ? spokenPreview
              : interimTranscript ||
                lastTranscript ||
                "Spoken commands will appear here and route directly to Gemini AI."}
          </p>
        </div>
      </div>

      {/* Unsupported / Quick Voice Simulation Fallback */}
      <div className="mt-4 border-t border-slate-400/10 pt-4">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
          {speechSupported ? "Quick Voice Test Triggers" : "Unsupported Browser Fallback"}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {SAMPLE_VOICE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={isThinking}
              onClick={() => onSimulateVoicePrompt(sample)}
              className="rounded-lg border border-slate-400/15 bg-[#111A2E]/80 px-2.5 py-1.5 text-[11px] text-[#94A3B8] transition-all hover:border-cyan-400/40 hover:bg-[#1a2742] hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-45"
            >
              “{sample}”
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
