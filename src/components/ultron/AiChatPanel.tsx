"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/ultron/types";
import { IconSend, UltronMark } from "./icons";

interface AiChatPanelProps {
  messages: ChatMessage[];
  isProcessing: boolean;
  onSendMessage: (text: string, source?: "text" | "voice" | "quick-action") => void;
  onClearChat: () => void;
  expanded?: boolean;
}

const SUGGESTED_PROMPTS = [
  "Run diagnostics",
  "Are external services connected?",
  "Inspect session memory",
];

export function AiChatPanel({
  messages,
  isProcessing,
  onSendMessage,
  onClearChat,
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
              Local UI Preview • Deterministic Simulated Replies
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

      {/* Transparent Demo Notice Banner */}
      <div
        role="note"
        className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-cyan-400/25 bg-gradient-to-r from-violet-500/10 via-[#111A2E]/90 to-cyan-400/10 px-3.5 py-2.5 text-[11px] text-slate-200"
      >
        <span>
          <strong className="font-mono uppercase tracking-wider text-cyan-300">
            Demo Mode:
          </strong>{" "}
          Replies below are generated locally. Gemini &amp; external APIs are not connected yet.
        </span>
      </div>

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
                  {message.isDemoResponse && (
                    <span className="rounded-md border border-cyan-400/30 bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-cyan-200">
                      Local Demo Response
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
                  </p>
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
              <p className="mt-1">Composing local demo response...</p>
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
          Message ULTRON local demo console
        </label>
        <input
          id="ultron-chat-input"
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Issue a command or question to ULTRON (local demo)..."
          autoComplete="off"
          className="h-11 flex-1 rounded-xl border border-slate-400/15 bg-[#0B1020]/85 px-4 text-sm text-[#F1F5F9] placeholder:text-slate-500 transition-colors focus:border-cyan-400/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
        />
        <button
          type="submit"
          disabled={!draft.trim() || isProcessing}
          aria-label="Send message"
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-cyan-400/35 bg-gradient-to-r from-violet-600 to-cyan-500 px-4.5 text-xs font-semibold uppercase tracking-wider text-white shadow-[0_8px_24px_-8px_rgba(34,211,238,0.65)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="hidden sm:inline">Send</span>
          <IconSend className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
