import type { IntegrationDescriptor, MemoryEntry } from "./types";

interface DemoContext {
  memoryCount: number;
  memoryEntries: MemoryEntry[];
  integrations: IntegrationDescriptor[];
  isMuted: boolean;
  speechSupported: boolean;
}

export interface DemoReplyResult {
  content: string;
  demoNote: string;
  suggestedMemory?: { key: string; summary: string };
}

/**
 * Generates transparent, deterministic local demo responses.
 * Clearly communicates that no real LLM or external API is connected.
 */
export function buildDemoResponse(
  rawInput: string,
  context: DemoContext,
): DemoReplyResult {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const connectedCount = 0;
  const totalSlots = context.integrations.length;

  if (lower.includes("diagnostic") || lower.includes("status") || lower.includes("health")) {
    return {
      content: [
        "ULTRON Local Diagnostics Complete:",
        "• Core Interface: Online (local browser UI state)",
        `• Audio Channel: ${context.isMuted ? "Muted" : "Active"} (${context.speechSupported ? "Browser SpeechRecognition available" : "SpeechRecognition unsupported in this browser"})`,
        `• Session Memory: ${context.memoryCount} local note(s) held in memory (non-persistent)`,
        `• External Services: ${connectedCount}/${totalSlots} connected (Gemini, ElevenLabs, Google Calendar, YouTube, and Persistent Memory remain unconnected).`,
      ].join("\n"),
      demoNote: "Local Demo Response • Deterministic UI diagnostics (no external AI model connected)",
    };
  }

  if (
    lower.includes("integration") ||
    lower.includes("external service") ||
    lower.includes("external api") ||
    lower.includes("services") ||
    lower.includes("connected") ||
    lower.includes("gemini") ||
    lower.includes("elevenlabs") ||
    lower.includes("calendar") ||
    lower.includes("youtube")
  ) {
    return {
      content:
        `External services status (${connectedCount}/${totalSlots} connected): Google Gemini, ElevenLabs, Google Calendar, YouTube, and Persistent Memory are currently NOT connected. Their adapter contracts are staged in the architecture so server-side credentials and handlers can be attached safely when ready.`,
      demoNote: "Local Demo Response • Static integration registry summary",
    };
  }

  if (lower.includes("memory") || lower.includes("remember") || lower.includes("summarize")) {
    const recentNote =
      context.memoryEntries.length > 0
        ? `Latest local note (${context.memoryEntries[0].key}): "${context.memoryEntries[0].summary}".`
        : "No custom session notes are stored yet.";
    return {
      content: `Session memory currently holds ${context.memoryCount} volatile item(s). ${recentNote} Persistent database storage is not connected yet, so entries reset when you reload.`,
      demoNote: "Local Demo Response • Session-only memory inspection",
    };
  }

  if (lower.includes("voice") || lower.includes("mic") || lower.includes("audio")) {
    return {
      content: context.speechSupported
        ? `Browser voice recognition is supported here and audio output is currently ${context.isMuted ? "muted" : "unmuted"}. Use the Voice Assistant microphone control to dictate a command locally.`
        : "This browser does not expose the Web Speech Recognition API, so live mic dictation is unavailable. You can still use the simulated voice prompt fallback or type commands directly.",
      demoNote: "Local Demo Response • Browser audio capability check",
    };
  }

  const trimmedPreview = input.length > 90 ? `${input.slice(0, 87)}...` : input;

  return {
    content: `Command acknowledged locally: "${trimmedPreview}".\n\nThis is a simulated demo reply from the ULTRON UI shell. No external AI model (such as Gemini) is connected yet, so live reasoning and external actions are disabled until an AI provider is wired in.`,
    demoNote: "Local Demo Response • Simulated reply (no real AI model connected)",
    suggestedMemory:
      input.length >= 12
        ? {
            key: "Last Prompt",
            summary: trimmedPreview,
          }
        : undefined,
  };
}
