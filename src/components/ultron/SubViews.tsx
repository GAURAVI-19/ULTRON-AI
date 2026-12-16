"use client";

import type {
  BrowserVoiceOption,
  IntegrationDescriptor,
  UltronSettings,
} from "@/lib/ultron/types";
import { IconIntegrations, IconSettings } from "./icons";

interface IntegrationsViewProps {
  integrations: IntegrationDescriptor[];
  onInspectIntegration: (integration: IntegrationDescriptor) => void;
}

export function IntegrationsView({
  integrations,
  onInspectIntegration,
}: IntegrationsViewProps) {
  return (
    <section className="glass-panel rounded-3xl p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-400/10 pb-4">
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
            <IconIntegrations className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-[#F1F5F9]">
              Integration Architecture Slots
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Persistent Memory runs on the local Node.js server store. Google Gemini verifies on your first live /api/chat reply.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-slate-400/20 bg-[#111A2E] px-3 py-1 font-mono text-[11px] tabular-nums text-[#94A3B8]">
          {integrations.filter((item) => item.status === "connected").length} / {integrations.length} Active
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {integrations.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/35"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-violet-300/90">
                    {item.category}
                  </span>
                  <h3 className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">
                    {item.name}
                  </h3>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                    item.status === "connected"
                      ? "border-cyan-400/35 bg-cyan-400/15 text-cyan-200"
                      : item.status === "error"
                        ? "border-amber-400/35 bg-amber-400/10 text-amber-200"
                        : item.status === "unverified"
                          ? "border-violet-400/30 bg-violet-500/15 text-violet-200"
                          : "border-slate-500/30 bg-[#0B1020]/75 text-[#94A3B8]"
                  }`}
                >
                  {item.statusLabel}
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#94A3B8]">
                {item.description}
              </p>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {item.requiredCapabilities.map((cap) => (
                  <span
                    key={cap}
                    className="rounded-md border border-slate-400/15 bg-[#0B1020]/70 px-2 py-0.5 text-[10px] text-[#94A3B8]"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-400/10 pt-3.5">
              <span className="font-mono text-[10px] text-[#94A3B8]">
                Contract: {item.adapterContract}
              </span>
              <button
                type="button"
                onClick={() => onInspectIntegration(item)}
                className="rounded-lg border border-slate-400/20 bg-[#151F35] px-3 py-1.5 text-[11px] font-medium text-[#F1F5F9] transition-all hover:border-cyan-400/45 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Inspect Slot
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

interface SettingsViewProps {
  settings: UltronSettings;
  isMuted: boolean;
  isSpeaking: boolean;
  ttsSupported: boolean;
  availableVoices: BrowserVoiceOption[];
  onUpdateSettings: (patch: Partial<UltronSettings>) => void;
  onToggleMute: () => void;
  onTestVoice: () => void;
  onStopVoicePreview: () => void;
}

export function SettingsView({
  settings,
  isMuted,
  isSpeaking,
  ttsSupported,
  availableVoices,
  onUpdateSettings,
  onToggleMute,
  onTestVoice,
  onStopVoicePreview,
}: SettingsViewProps) {
  return (
    <section className="glass-panel rounded-3xl p-6 sm:p-7">
      <div className="flex items-center gap-3.5 border-b border-slate-400/10 pb-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15 text-cyan-300">
          <IconSettings className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-[#F1F5F9]">
            Command Center Preferences
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Configure local browser interface, memory extraction, animation, and speech behavior
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4">
          <div>
            <p id="setting-auto-memory" className="text-sm font-medium text-[#F1F5F9]">
              Conservative Auto-Memory Extraction
            </p>
            <p className="text-xs text-[#94A3B8]">
              Extract explicit preferences, goals, and project instructions from chat messages (never saves credentials or casual chatter).
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="setting-auto-memory"
            aria-checked={settings.autoMemoryExtraction}
            onClick={() =>
              onUpdateSettings({
                autoMemoryExtraction: !settings.autoMemoryExtraction,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.autoMemoryExtraction
                ? "border-cyan-400/50 bg-gradient-to-r from-violet-500 to-cyan-400"
                : "border-slate-500/35 bg-[#0B1020]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.autoMemoryExtraction ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4">
          <div>
            <p id="setting-master-mute" className="text-sm font-medium text-[#F1F5F9]">
              Master Audio Mute
            </p>
            <p className="text-xs text-[#94A3B8]">
              Silence speech recognition triggers and browser voice readout.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="setting-master-mute"
            aria-checked={isMuted}
            onClick={onToggleMute}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              isMuted
                ? "border-amber-400/50 bg-amber-400/30"
                : "border-slate-500/35 bg-[#0B1020]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isMuted ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4">
          <div>
            <p id="setting-speech-readout" className="text-sm font-medium text-[#F1F5F9]">
              Browser Speech Synthesis Readout
            </p>
            <p className="text-xs text-[#94A3B8]">
              Optionally speak assistant responses via browser SpeechSynthesis when unmuted.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="setting-speech-readout"
            aria-checked={settings.speechReadoutEnabled}
            onClick={() =>
              onUpdateSettings({
                speechReadoutEnabled: !settings.speechReadoutEnabled,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.speechReadoutEnabled
                ? "border-cyan-400/50 bg-gradient-to-r from-violet-500 to-cyan-400"
                : "border-slate-500/35 bg-[#0B1020]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.speechReadoutEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4">
          <div>
            <p id="setting-orbital-animation" className="text-sm font-medium text-[#F1F5F9]">
              Core Orbital Animation
            </p>
            <p className="text-xs text-[#94A3B8]">
              Enable subtle pulsing and orbital ring motion on the ULTRON core.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="setting-orbital-animation"
            aria-checked={settings.wakeAnimationEnabled}
            onClick={() =>
              onUpdateSettings({
                wakeAnimationEnabled: !settings.wakeAnimationEnabled,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.wakeAnimationEnabled
                ? "border-cyan-400/50 bg-gradient-to-r from-violet-500 to-cyan-400"
                : "border-slate-500/35 bg-[#0B1020]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.wakeAnimationEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4">
          <div>
            <p id="setting-compact-cards" className="text-sm font-medium text-[#F1F5F9]">
              Compact Overview Cards
            </p>
            <p className="text-xs text-[#94A3B8]">
              Hide secondary integration subtitles on the top system status cards.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="setting-compact-cards"
            aria-checked={settings.compactMetrics}
            onClick={() =>
              onUpdateSettings({ compactMetrics: !settings.compactMetrics })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.compactMetrics
                ? "border-cyan-400/50 bg-gradient-to-r from-violet-500 to-cyan-400"
                : "border-slate-500/35 bg-[#0B1020]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.compactMetrics ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4 sm:flex-row sm:items-center">
          <div>
            <label htmlFor="voice-lang-select" className="text-sm font-medium text-[#F1F5F9]">
              Speech Recognition Locale
            </label>
            <p className="text-xs text-[#94A3B8]">
              Language tag passed to browser Web Speech Recognition.
            </p>
          </div>
          <div className="relative inline-flex items-center">
            <select
              id="voice-lang-select"
              value={settings.voiceLanguage}
              onChange={(event) =>
                onUpdateSettings({ voiceLanguage: event.target.value })
              }
              className="w-full appearance-none rounded-xl border border-slate-400/20 bg-[#0B1020] py-2.5 pl-3.5 pr-9 text-xs leading-5 text-[#F1F5F9] transition-colors focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 sm:w-auto"
            >
              <option value="en-US">English (US)</option>
              <option value="en-GB">English (UK)</option>
              <option value="en-IN">English (IN)</option>
            </select>
            <svg
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute right-3 h-4 w-4 text-[#94A3B8]"
            >
              <path
                d="M6 8l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4">
          <div>
            <p id="setting-continuous-voice" className="text-sm font-medium text-[#F1F5F9]">
              Continuous Voice Conversation
            </p>
            <p className="text-xs text-[#94A3B8]">
              Automatically resume listening after ULTRON finishes speaking a voice reply (off by default).
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="setting-continuous-voice"
            aria-checked={settings.continuousConversation}
            onClick={() =>
              onUpdateSettings({
                continuousConversation: !settings.continuousConversation,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.continuousConversation
                ? "border-cyan-400/50 bg-gradient-to-r from-violet-500 to-cyan-400"
                : "border-slate-500/35 bg-[#0B1020]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.continuousConversation ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4 sm:flex-row sm:items-center">
          <div>
            <label htmlFor="voice-profile-select" className="text-sm font-medium text-[#F1F5F9]">
              Browser Voice Profile
            </label>
            <p className="text-xs text-[#94A3B8]">
              {ttsSupported
                ? `${availableVoices.length} browser voice${availableVoices.length === 1 ? "" : "s"} detected for speech synthesis.`
                : "Speech synthesis is unsupported in this browser."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative inline-flex items-center">
              <select
                id="voice-profile-select"
                value={settings.voiceURI}
                disabled={!ttsSupported}
                onChange={(event) =>
                  onUpdateSettings({ voiceURI: event.target.value })
                }
                className="w-full max-w-64 appearance-none rounded-xl border border-slate-400/20 bg-[#0B1020] py-2.5 pl-3.5 pr-9 text-xs leading-5 text-[#F1F5F9] transition-colors focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 disabled:opacity-45 sm:w-auto"
              >
                <option value="">System Default (Auto)</option>
                {availableVoices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </select>
              <svg
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute right-3 h-4 w-4 text-[#94A3B8]"
              >
                <path
                  d="M6 8l4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <button
              type="button"
              onClick={isSpeaking ? onStopVoicePreview : onTestVoice}
              disabled={!ttsSupported || isMuted}
              className="rounded-xl border border-cyan-400/30 bg-[#151F35] px-3 py-2 text-xs font-medium text-cyan-200 transition-colors hover:border-cyan-400/50 hover:bg-[#1a2742] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isSpeaking ? "Stop Preview" : "Test Voice"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-400/15 bg-[#111A2E]/75 p-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="speech-rate-range" className="text-sm font-medium text-[#F1F5F9]">
                Speech Rate
              </label>
              <span className="font-mono text-xs tabular-nums text-cyan-300">
                {settings.speechRate.toFixed(2)}x
              </span>
            </div>
            <input
              id="speech-rate-range"
              type="range"
              min="0.6"
              max="1.5"
              step="0.05"
              value={settings.speechRate}
              onChange={(event) =>
                onUpdateSettings({ speechRate: Number(event.target.value) })
              }
              className="mt-2.5 w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="speech-pitch-range" className="text-sm font-medium text-[#F1F5F9]">
                Speech Pitch
              </label>
              <span className="font-mono text-xs tabular-nums text-violet-300">
                {settings.speechPitch.toFixed(2)}
              </span>
            </div>
            <input
              id="speech-pitch-range"
              type="range"
              min="0.6"
              max="1.4"
              step="0.05"
              value={settings.speechPitch}
              onChange={(event) =>
                onUpdateSettings({ speechPitch: Number(event.target.value) })
              }
              className="mt-2.5 w-full accent-violet-400"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
