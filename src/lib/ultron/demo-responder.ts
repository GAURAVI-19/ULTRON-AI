import type {
  GeminiConnectionStatus,
  IntegrationDescriptor,
  MemoryEntry,
} from "./types";

interface DemoContext {
  memoryCount: number;
  memoryEntries: MemoryEntry[];
  integrations: IntegrationDescriptor[];
  geminiStatus: GeminiConnectionStatus;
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
  const connectedCount = 1 + (context.geminiStatus === "connected" ? 1 : 0);
  const totalSlots = context.integrations.length;
  const geminiSummary =
    context.geminiStatus === "connected"
      ? "Google Gemini is verified via /api/chat"
      : context.geminiStatus === "error"
        ? "Google Gemini (/api/chat) reported an error on the last check"
        : "Google Gemini (/api/chat) is staged and unverified";

  if (lower.includes("diagnostic") || lower.includes("status") || lower.includes("health")) {
    return {
      content: [
        "ULTRON Local Diagnostics Complete:",
        "• Core Interface: Online (local browser UI state)",
        `• AI Route: ${geminiSummary}`,
        `• Audio Channel: ${context.isMuted ? "Muted" : "Active"} (${context.speechSupported ? "Browser SpeechRecognition available" : "SpeechRecognition unsupported in this browser"})`,
        `• Persistent Memory: ${context.memoryCount} saved item(s) via server MemoryRepository (local JSON dev store)`,
        `• External Services: ${connectedCount}/${totalSlots} active (ElevenLabs, Google Calendar, and YouTube remain unconnected).`,
      ].join("\n"),
      demoNote: "Local Diagnostic Summary • Browser & server memory check",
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
        `Services status (${connectedCount}/${totalSlots} active): Persistent Memory is active (local Node.js JSON file store). ${geminiSummary}. ElevenLabs, Google Calendar, and YouTube are currently NOT connected.`,
      demoNote: "Local Diagnostic Summary • Integration registry check",
    };
  }

  if (lower.includes("memory") || lower.includes("remember") || lower.includes("summarize")) {
    const recentNote =
      context.memoryEntries.length > 0
        ? `Latest saved memory (${context.memoryEntries[0].category} — ${context.memoryEntries[0].title}): "${context.memoryEntries[0].content}".`
        : "No persistent memories are stored yet.";
    return {
      content: `Persistent memory currently holds ${context.memoryCount} item(s) in the local server store (.ultron-data/memories.json). ${recentNote}`,
      demoNote: "Local Diagnostic Summary • Persistent memory inspection",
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
    content: `Command acknowledged locally: "${trimmedPreview}".\n\nThis is a local diagnostic reply from the ULTRON UI shell. Send a normal chat message to query Gemini via /api/chat.`,
    demoNote: "Local Diagnostic Summary",
  };
}
