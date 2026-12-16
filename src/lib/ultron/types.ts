export type NavSection =
  | "dashboard"
  | "chat"
  | "voice"
  | "memory"
  | "integrations"
  | "settings";

export type CoreStatus = "online" | "listening" | "processing" | "muted";

export type VoiceStatus =
  | "idle"
  | "listening"
  | "processing"
  | "muted"
  | "unsupported"
  | "error";

export type IntegrationId =
  | "gemini"
  | "elevenlabs"
  | "google-calendar"
  | "youtube"
  | "persistent-memory";

export type GeminiConnectionStatus = "unverified" | "connected" | "error";

export type IntegrationConnectionState =
  | "not_connected"
  | "unverified"
  | "connected"
  | "error";

export interface IntegrationDescriptor {
  id: IntegrationId;
  name: string;
  category: "Intelligence" | "Voice Synthesis" | "Productivity" | "Media" | "Storage";
  status: IntegrationConnectionState;
  statusLabel: string;
  description: string;
  adapterContract: string;
  requiredCapabilities: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  isDemoResponse: boolean;
  provider?: "gemini" | "local-demo";
  model?: string;
  isError?: boolean;
  source?: "text" | "voice" | "quick-action";
  demoNote?: string;
}

export interface ActivityItem {
  id: string;
  category: "system" | "chat" | "voice" | "action" | "settings";
  title: string;
  detail: string;
  timestamp: string;
}

export interface MemoryEntry {
  id: string;
  key: string;
  summary: string;
  scope: "session-local";
  createdAt: string;
}

export interface UltronSettings {
  speechReadoutEnabled: boolean;
  wakeAnimationEnabled: boolean;
  compactMetrics: boolean;
  voiceLanguage: string;
}

/**
 * Future-ready service adapter interfaces.
 * Implementations can be wired via server actions or API routes once credentials
 * and backend providers are configured.
 */
export interface AiProviderRequest {
  prompt: string;
  history: Pick<ChatMessage, "role" | "content">[];
  memoryContext?: MemoryEntry[];
}

export interface AiProviderResponse {
  content: string;
  provider: "local-demo" | "gemini";
  isDemo: boolean;
}

export interface AiProviderAdapter {
  readonly id: string;
  readonly isConnected: boolean;
  generateReply(request: AiProviderRequest): Promise<AiProviderResponse>;
}

export interface VoiceProviderAdapter {
  readonly id: string;
  readonly isConnected: boolean;
  synthesizeSpeech(text: string): Promise<void>;
}

export interface MemoryStoreAdapter {
  readonly id: string;
  readonly isPersistent: boolean;
  listEntries(): MemoryEntry[];
}
