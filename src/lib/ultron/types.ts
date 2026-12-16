export type NavSection =
  | "dashboard"
  | "chat"
  | "voice"
  | "memory"
  | "integrations"
  | "settings";

export type CoreStatus = "online" | "listening" | "processing" | "speaking" | "muted";

export type VoiceStatus =
  | "idle"
  | "listening"
  | "processing"
  | "speaking"
  | "muted"
  | "unsupported"
  | "error";

export type GeminiConnectionStatus = "unverified" | "connected" | "error";

export type IntegrationId =
  | "gemini"
  | "elevenlabs"
  | "google-calendar"
  | "youtube"
  | "persistent-memory";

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

export const MEMORY_CATEGORIES = [
  "Personal Preferences",
  "Projects",
  "Career & Goals",
  "Technical Preferences",
  "Important Facts",
  "Custom Memories",
] as const;

export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];

export type MemorySource = "manual" | "extracted";

export type MemoryPersistenceStatus = "loading" | "ready" | "saving" | "error";

export interface MemoryEntry {
  id: string;
  title: string;
  content: string;
  category: MemoryCategory;
  keywords: string[];
  source: MemorySource;
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string;
}

export interface MemoryMutationInput {
  title: string;
  content: string;
  category: MemoryCategory;
  keywords?: string[];
  source?: MemorySource;
}

export interface MemoryUpdateInput {
  title?: string;
  content?: string;
  category?: MemoryCategory;
  keywords?: string[];
}

export interface MemoryListQuery {
  search?: string;
  category?: MemoryCategory | "All";
}

export interface MemoryStats {
  total: number;
  byCategory: Record<MemoryCategory, number>;
  storageBackend: "local-json-file";
  productionSafeForServerless: false;
}

export interface ExtractedMemorySummary {
  id: string;
  title: string;
  category: MemoryCategory;
  action: "created" | "updated";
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
  usedMemoryCount?: number;
  extractedMemories?: ExtractedMemorySummary[];
}

export interface ActivityItem {
  id: string;
  category: "system" | "chat" | "voice" | "action" | "settings" | "memory";
  title: string;
  detail: string;
  timestamp: string;
}

export interface BrowserVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  default: boolean;
}

export interface UltronSettings {
  speechReadoutEnabled: boolean;
  wakeAnimationEnabled: boolean;
  compactMetrics: boolean;
  voiceLanguage: string;
  autoMemoryExtraction: boolean;
  voiceURI: string;
  speechRate: number;
  speechPitch: number;
  continuousConversation: boolean;
  speechPauseMs: number;
}

/**
 * Future-ready service adapter interfaces.
 * Implementations can be wired via server actions or API routes once credentials
 * and backend providers are configured.
 */
export interface AiProviderRequest {
  prompt: string;
  history: Pick<ChatMessage, "role" | "content">[];
  memoryContext?: Pick<MemoryEntry, "title" | "content" | "category">[];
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

export interface SpeechToTextCallbacks {
  onStart?: () => void;
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  onError?: (errorMessage: string, errorCode: string) => void;
  onEnd?: () => void;
}

export interface SpeechToTextOptions {
  lang: string;
  pauseCommitMs: number;
}

export interface SpeechToTextAdapter {
  isSupported(): boolean;
  start(options: SpeechToTextOptions, callbacks: SpeechToTextCallbacks): void;
  stop(): void;
  abort(): void;
}

export interface TextToSpeechOptions {
  lang: string;
  voiceURI?: string;
  rate: number;
  pitch: number;
}

export interface TextToSpeechCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onStop?: () => void;
  onError?: (message: string) => void;
}

export interface TextToSpeechAdapter {
  isSupported(): boolean;
  getVoices(): BrowserVoiceOption[];
  onVoicesChanged(listener: () => void): () => void;
  speak(text: string, options: TextToSpeechOptions, callbacks?: TextToSpeechCallbacks): void;
  stop(): void;
}

export interface VoiceProviderAdapter {
  readonly id: string;
  readonly isConnected: boolean;
  synthesizeSpeech(text: string): Promise<void>;
}

export interface MemoryStoreAdapter {
  readonly id: string;
  readonly isPersistent: boolean;
  listEntries(): Promise<MemoryEntry[]>;
}
