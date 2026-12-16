"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, GeminiConnectionStatus } from "@/lib/ultron/types";
import { IconAlert, IconSend, UltronMark } from "./icons";

interface AiChatPanelProps {
  messages: ChatMessage[];
  isProcessing: boolean;
  geminiStatus: GeminiConnectionStatus;
  chatError: string | null;
  onDismissError: () => void;
  onSendMessage: (text: string, source?: "text" | "voice" | "quick-action") => void;
  onClearChat: () => void;
  onOpenMemory?: () => void;
  expanded?: boolean;
}

const SUGGESTED_PROMPTS = [
  "Summarize my active ULTRON session",
  "How can you assist me today?",
  "Draft a focused 3-step work plan",
];

export function AiChatPanel({
  messages,
  isProcessing,
  geminiStatus,
  chatError,
  onDismissError,
  onSendMessage,
  onClearChat,
  onOpenMemory,
  expanded = false,
}: AiChatPanelProps) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length, isProcessing]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isProcessing) return;
    onSendMessage(trimmed, "text");
    setDraft("");
  };

  return (
    <section
      aria-label="ULTRON AI Chat Console"
      className={`glass-panel flex flex-col rounded-3xl p-5 sm:p-6 ${
        expanded ? "min-h-[34rem]" : "h-full min-h-[24rem]"
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-400/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/30 bg-gradient-to-br from-violet-500/20 to-cyan-400/15 text-cyan-300">
            <UltronMark className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-[#F1F5F9]">
              AI Chat Console
            </h2>
            <p className="text-[11px] text-[#94A3B8]">
              {geminiStatus === "connected"
                ? "Connected via /api/chat • Gemini API"
                : geminiStatus === "error"
                  ? "Gemini API Error • Check server configuration"
                  : "Gemini Route Staged • Send a message to verify"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearChat}
          className="rounded-xl border border-slate-400/15 bg-[#111A2E]/85 px-3 py-1.5 text-[11px] font-medium text-[#94A3B8] transition-all hover:border-violet-400/35 hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          Clear Log
        </button>
      </div>

      {/* Connection Status Notice Banner */}
      <div
        role="note"
        className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-cyan-400/25 bg-gradient-to-r from-violet-500/10 via-[#111A2E]/90 to-cyan-400/10 px-3.5 py-2.5 text-[11px] text-slate-200"
      >
        <span>
          {geminiStatus === "connected" ? (
            <>
              <strong className="font-mono uppercase tracking-wider text-cyan-300">
                Gemini Live:
              </strong>{" "}
              Connected via server-side <code className="font-mono text-cyan-200">/api/chat</code>. ElevenLabs, Calendar &amp; YouTube remain disconnected.
            </>
          ) : geminiStatus === "error" ? (
            <>
              <strong className="font-mono uppercase tracking-wider text-amber-300">
                API Notice:
              </strong>{" "}
              Unable to verify Gemini response from <code className="font-mono text-amber-200">/api/chat</code>. Check server logs or configuration.
            </>
          ) : (
            <>
              <strong className="font-mono uppercase tracking-wider text-cyan-300">
                Ready (Unverified):
              </strong>{" "}
              Messages route to <code className="font-mono text-cyan-200">/api/chat</code>. Gemini connection is confirmed once a live reply succeeds.
            </>
          )}
        </span>
      </div>

      {chatError && (
        <div
          role="alert"
          className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200"
        >
          <div className="flex items-start gap-2">
            <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{chatError}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss chat error"
            className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-amber-200/80 hover:text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Messages Feed */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
        className={`ultron-scroll mt-3.5 flex-1 space-y-3 overflow-y-auto pr-1.5 ${
          expanded ? "max-h-[26rem]" : "max-h-[16.5rem]"
        }`}
      >
        {messages.map((message) => {
          const isUser = message.role === "user";
          return (
            <div
              key={message.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3.5 text-xs leading-relaxed sm:max-w-[85%] sm:text-[13px] ${
                  isUser
                    ? "border border-violet-400/35 bg-gradient-to-br from-violet-600/30 via-violet-500/20 to-[#151F35] text-[#F1F5F9] shadow-[0_8px_24px_-14px_rgba(139,92,246,0.65)]"
                    : message.isError
                      ? "border border-amber-400/35 bg-amber-400/10 text-amber-100"
                      : "border border-slate-400/15 bg-[#111A2E]/85 text-[#F1F5F9]"
                }`}
              >
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    {isUser ? "Commander" : "ULTRON"}
                  </span>
                  {message.source === "voice" && (
                    <span className="rounded-md border border-violet-400/25 bg-violet-500/15 px-1.5 py-0.5 font-mono text-[9px] uppercase text-violet-200">
                      Voice
                    </span>
                  )}
                  {message.provider === "gemini" && !message.isError && (
                    <span className="rounded-md border border-cyan-400/35 bg-gradient-to-r from-violet-500/20 to-cyan-400/20 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-cyan-200">
                      Gemini{message.model ? ` • ${message.model}` : ""}
                    </span>
                  )}
                  {message.isError && (
                    <span className="rounded-md border border-amber-400/35 bg-amber-400/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-200">
                      Error Notice
                    </span>
                  )}
                  {message.isDemoResponse && (
                    <span className="rounded-md border border-cyan-400/30 bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-cyan-200">
                      Local Notice
                    </span>
                  )}
                  <span className="font-mono text-[10px] text-slate-500">
                    {message.timestamp}
                  </span>
                </div>

                <p className="whitespace-pre-line">{message.content}</p>

                {message.demoNote && (
                  <p className="mt-2.5 border-t border-slate-400/10 pt-1.5 font-mono text-[10px] text-[#94A3B8]">
                    {message.demoNote}
                    {typeof message.usedMemoryCount === "number" && message.usedMemoryCount > 0
                      ? ` • ${message.usedMemoryCount} memory ${message.usedMemoryCount === 1 ? "item" : "items"} referenced`
                      : ""}
                  </p>
                )}

                {message.extractedMemories && message.extractedMemories.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-1.5 text-[10px] text-indigo-100">
                    <span>
                      Saved {message.extractedMemories.length}{" "}
                      {message.extractedMemories.length === 1 ? "memory" : "memories"}:{" "}
                      {message.extractedMemories.map((item) => item.title).join(", ")}
                    </span>
                    {onOpenMemory && (
                      <button
                        type="button"
                        onClick={onOpenMemory}
                        className="font-mono uppercase tracking-wider text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        Manage
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isProcessing && (
          <div className="flex items-start">
            <div className="rounded-2xl border border-cyan-400/25 bg-[#111A2E]/90 px-4 py-3 text-xs text-[#94A3B8]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                ULTRON
              </span>
              <p className="mt-1">Awaiting Gemini response...</p>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Prompt Suggestions */}
      <div className="mt-3.5 flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSendMessage(prompt, "text")}
            disabled={isProcessing}
            className="rounded-lg border border-slate-400/15 bg-[#111A2E]/80 px-2.5 py-1.5 text-[11px] text-[#94A3B8] transition-all hover:border-violet-400/40 hover:bg-[#1a2742] hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="mt-3.5 flex items-center gap-2.5">
        <label htmlFor="ultron-chat-input" className="sr-only">
          Message ULTRON AI chat
        </label>
        <input
          id="ultron-chat-input"
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask ULTRON anything..."
          autoComplete="off"
          className="h-11 flex-1 rounded-xl border border-slate-400/15 bg-[#0B1020]/85 px-4 text-sm text-[#F1F5F9] placeholder:text-slate-500 transition-colors focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
        />
        <button
          type="submit"
          disabled={!draft.trim() || isProcessing}
          aria-label="Send message"
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-cyan-400/35 bg-gradient-to-r from-violet-600 to-cyan-500 px-4.5 text-xs font-semibold uppercase tracking-wider text-white shadow-[0_8px_24px_-8px_rgba(34,211,238,0.65)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="hidden sm:inline">{isProcessing ? "Sending..." : "Send"}</span>
          <IconSend className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
