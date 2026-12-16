import type {
  AiProviderAdapter,
  IntegrationDescriptor,
  MemoryStoreAdapter,
  VoiceProviderAdapter,
} from "./types";

/**
 * Registry of future integration slots.
 * All external services are intentionally disconnected in this local UI build;
 * no API keys or remote calls are configured here.
 */
export const INTEGRATION_REGISTRY: IntegrationDescriptor[] = [
  {
    id: "gemini",
    name: "Google Gemini",
    category: "Intelligence",
    status: "unverified",
    statusLabel: "Ready (Unverified)",
    description:
      "Primary reasoning and multimodal model slot wired to POST /api/chat. Status upgrades to Connected after a verified server response.",
    adapterContract: "AiProviderAdapter",
    requiredCapabilities: ["Server-side /api/chat", "Conversation history", "Session context"],
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs Voice",
    category: "Voice Synthesis",
    status: "not_connected",
    statusLabel: "Not Connected",
    description:
      "Neural voice synthesis slot. Browser Web Speech API handles local mic capture when supported.",
    adapterContract: "VoiceProviderAdapter",
    requiredCapabilities: ["Low-latency TTS stream", "Custom voice profile"],
  },
  {
    id: "google-calendar",
    name: "Google Calendar",
    category: "Productivity",
    status: "not_connected",
    statusLabel: "Not Connected",
    description:
      "Schedule awareness, briefing summaries, and event orchestration slot awaiting OAuth configuration.",
    adapterContract: "ExternalCalendarAdapter",
    requiredCapabilities: ["OAuth 2.0 scope", "Upcoming agenda sync"],
  },
  {
    id: "youtube",
    name: "YouTube Data API",
    category: "Media",
    status: "not_connected",
    statusLabel: "Not Connected",
    description:
      "Media briefing, transcript lookup, and channel monitoring slot awaiting API setup.",
    adapterContract: "ExternalMediaAdapter",
    requiredCapabilities: ["Video metadata query", "Playlist & caption inspection"],
  },
  {
    id: "persistent-memory",
    name: "Persistent Memory Store",
    category: "Storage",
    status: "connected",
    statusLabel: "Local File Store",
    description:
      "Server-side MemoryRepository persisted to local JSON (.ultron-data/memories.json) for local Node.js dev; upgradeable to PostgreSQL/Supabase/Neon.",
    adapterContract: "MemoryRepository",
    requiredCapabilities: ["Atomic file persistence", "Relevance retrieval", "DB-ready interface"],
  },
];

export const UNCONNECTED_AI_ADAPTER: AiProviderAdapter = {
  id: "gemini-unconnected",
  isConnected: false,
  async generateReply() {
    throw new Error("Gemini adapter is not connected yet.");
  },
};

export const UNCONNECTED_VOICE_ADAPTER: VoiceProviderAdapter = {
  id: "elevenlabs-unconnected",
  isConnected: false,
  async synthesizeSpeech() {
    throw new Error("ElevenLabs adapter is not connected yet.");
  },
};

export const SESSION_MEMORY_ADAPTER: MemoryStoreAdapter = {
  id: "memory-session-only",
  isPersistent: false,
  async listEntries() {
    return [];
  },
};
