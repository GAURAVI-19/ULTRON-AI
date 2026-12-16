"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { INTEGRATION_REGISTRY } from "@/lib/ultron/adapters";
import { buildDemoResponse } from "@/lib/ultron/demo-responder";
import type {
  ActivityItem,
  ChatMessage,
  CoreStatus,
  ExtractedMemorySummary,
  GeminiConnectionStatus,
  IntegrationDescriptor,
  MemoryEntry,
  MemoryMutationInput,
  MemoryPersistenceStatus,
  MemoryUpdateInput,
  NavSection,
  UltronSettings,
  VoiceStatus,
} from "@/lib/ultron/types";
import { AiChatPanel } from "./AiChatPanel";
import { AiCore } from "./AiCore";
import { Header } from "./Header";
import { MemoryPanel } from "./MemoryPanel";
import { QuickActionsPanel, type QuickActionItem } from "./QuickActionsPanel";
import { RecentActivityPanel } from "./RecentActivityPanel";
import { Sidebar } from "./Sidebar";
import { IntegrationsView, SettingsView } from "./SubViews";
import { SystemOverviewCards } from "./SystemOverviewCards";
import { VoiceAssistantPanel } from "./VoiceAssistantPanel";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as WindowWithSpeech;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function subscribeNoop() {
  return () => {};
}

function getSpeechSupportSnapshot(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

function getSpeechSupportServerSnapshot(): boolean {
  return false;
}

function subscribeClock(callback: () => void) {
  const intervalId = window.setInterval(callback, 1000);
  return () => window.clearInterval(intervalId);
}

function getClockSnapshot(): number {
  return Math.floor(Date.now() / 1000);
}

function getClockServerSnapshot(): number {
  return 0;
}

function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatGreeting(hour: number): string {
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function mapSpeechError(errorCode: string): string {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Allow microphone access in your browser settings and try again.";
    case "audio-capture":
      return "No microphone input device was detected. Connect an audio input device and retry.";
    case "no-speech":
      return "No speech was detected before the mic timed out. Click the microphone to try again.";
    case "network":
      return "Browser speech recognition encountered a network error while reaching its speech service.";
    case "aborted":
      return "Voice capture was interrupted.";
    default:
      return `Voice recognition encountered an issue (${errorCode}).`;
  }
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "msg-boot-1",
    role: "assistant",
    content:
      "ULTRON command shell initialized. Send a message or voice command to chat with Gemini via /api/chat, or use Quick Actions for local diagnostics.",
    timestamp: "Session Start",
    isDemoResponse: true,
    provider: "local-demo",
    demoNote: "Local Startup Notice • Gemini connection verifies on your first live reply",
  },
];

const INITIAL_ACTIVITIES: ActivityItem[] = [
  {
    id: "act-boot-1",
    category: "system",
    title: "Command Center Initialized",
    detail: "Loaded ULTRON UI shell; /api/chat and /api/memory staged.",
    timestamp: "Session Start",
  },
  {
    id: "act-boot-2",
    category: "system",
    title: "Adapter Registry Staged",
    detail: "Persistent Memory active (local JSON dev store); Gemini unverified until first reply.",
    timestamp: "Session Start",
  },
];

export function UltronCommandCenter() {
  const speechSupported = useSyncExternalStore(
    subscribeNoop,
    getSpeechSupportSnapshot,
    getSpeechSupportServerSnapshot,
  );

  const epochSeconds = useSyncExternalStore(
    subscribeClock,
    getClockSnapshot,
    getClockServerSnapshot,
  );

  const [activeSection, setActiveSection] = useState<NavSection>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isMuted, setIsMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState<GeminiConnectionStatus>("unverified");
  const [chatError, setChatError] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [lastTranscript, setLastTranscript] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [activities, setActivities] = useState<ActivityItem[]>(INITIAL_ACTIVITIES);
  const [memoryEntries, setMemoryEntries] = useState<MemoryEntry[]>([]);
  const [memoryStatus, setMemoryStatus] = useState<MemoryPersistenceStatus>("loading");
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [settings, setSettings] = useState<UltronSettings>({
    speechReadoutEnabled: false,
    wakeAnimationEnabled: true,
    compactMetrics: false,
    voiceLanguage: "en-US",
    autoMemoryExtraction: true,
  });

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const replyTimeoutRef = useRef<number | null>(null);
  const inFlightRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const idCounterRef = useRef(10);

  const nextId = useCallback((prefix: string) => {
    idCounterRef.current += 1;
    return `${prefix}-${idCounterRef.current}`;
  }, []);

  const currentTimestamp = useCallback(() => {
    return formatTimeLabel(new Date());
  }, []);

  const logActivity = useCallback(
    (category: ActivityItem["category"], title: string, detail: string) => {
      const entry: ActivityItem = {
        id: nextId("act"),
        category,
        title,
        detail,
        timestamp: currentTimestamp(),
      };
      setActivities((prev) => [entry, ...prev].slice(0, 25));
    },
    [currentTimestamp, nextId],
  );

  const speakIfEnabled = useCallback(
    (text: string) => {
      if (
        isMuted ||
        !settings.speechReadoutEnabled ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      ) {
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = settings.voiceLanguage;
      utterance.rate = 1.0;
      utterance.pitch = 0.92;
      window.speechSynthesis.speak(utterance);
    },
    [isMuted, settings.speechReadoutEnabled, settings.voiceLanguage],
  );

  const loadMemories = useCallback(async () => {
    setMemoryStatus("loading");
    setMemoryError(null);
    try {
      const response = await fetch("/api/memory", {
        method: "GET",
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as {
        entries?: MemoryEntry[];
        error?: string;
      } | null;

      if (!response.ok || !Array.isArray(payload?.entries)) {
        throw new Error(payload?.error || "Unable to load persistent memories.");
      }

      setMemoryEntries(payload.entries);
      setMemoryStatus("ready");
    } catch (error) {
      setMemoryStatus("error");
      setMemoryError(
        error instanceof Error ? error.message : "Unable to load persistent memories.",
      );
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function hydrateMemories() {
      try {
        const response = await fetch("/api/memory", {
          method: "GET",
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as {
          entries?: MemoryEntry[];
          error?: string;
        } | null;

        if (cancelled) return;

        if (!response.ok || !Array.isArray(payload?.entries)) {
          throw new Error(payload?.error || "Unable to load persistent memories.");
        }

        setMemoryEntries(payload.entries);
        setMemoryStatus("ready");
        setMemoryError(null);
      } catch (error) {
        if (cancelled) return;
        setMemoryStatus("error");
        setMemoryError(
          error instanceof Error ? error.message : "Unable to load persistent memories.",
        );
      }
    }
    void hydrateMemories();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSendMessage = useCallback(
    async (rawText: string, source: "text" | "voice" | "quick-action" = "text") => {
      const trimmed = rawText.trim();
      if (!trimmed || inFlightRef.current) return;

      const userMsg: ChatMessage = {
        id: nextId("msg"),
        role: "user",
        content: trimmed,
        timestamp: currentTimestamp(),
        isDemoResponse: false,
        source,
      };

      const historyPayload = messages
        .filter(
          (msg) =>
            (msg.role === "user" || msg.role === "assistant") &&
            !msg.isError &&
            msg.id !== "msg-boot-1",
        )
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
        }));

      inFlightRef.current = true;
      setIsProcessing(true);
      setChatError(null);
      setMessages((prev) => [...prev, userMsg]);

      logActivity(
        source === "voice" ? "voice" : source === "quick-action" ? "action" : "chat",
        source === "voice"
          ? "Voice Command Dispatched"
          : source === "quick-action"
            ? "Quick Action Triggered"
            : "Chat Message Sent",
        trimmed,
      );

      if (source === "quick-action") {
        if (replyTimeoutRef.current !== null) {
          window.clearTimeout(replyTimeoutRef.current);
        }

        replyTimeoutRef.current = window.setTimeout(() => {
          const result = buildDemoResponse(trimmed, {
            memoryCount: memoryEntries.length,
            memoryEntries,
            integrations: INTEGRATION_REGISTRY,
            geminiStatus,
            isMuted,
            speechSupported,
          });

          const assistantMsg: ChatMessage = {
            id: nextId("msg"),
            role: "assistant",
            content: result.content,
            timestamp: currentTimestamp(),
            isDemoResponse: true,
            provider: "local-demo",
            demoNote: result.demoNote,
          };

          setMessages((prev) => [...prev, assistantMsg]);
          inFlightRef.current = false;
          setIsProcessing(false);
          speakIfEnabled(result.content);
        }, 220);
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            autoExtract: settings.autoMemoryExtraction,
          }),
          signal: controller.signal,
        });

        let payload: {
          reply?: unknown;
          model?: unknown;
          provider?: unknown;
          usedMemoryCount?: unknown;
          extractedMemories?: unknown;
          error?: unknown;
        } | null = null;

        try {
          payload = (await response.json()) as {
            reply?: unknown;
            model?: unknown;
            provider?: unknown;
            usedMemoryCount?: unknown;
            extractedMemories?: unknown;
            error?: unknown;
          };
        } catch {
          payload = null;
        }

        if (!response.ok || typeof payload?.reply !== "string" || !payload.reply.trim()) {
          const serverError =
            typeof payload?.error === "string" && payload.error.trim()
              ? payload.error.trim()
              : `Gemini API request failed (HTTP ${response.status}).`;
          throw new Error(serverError);
        }

        const replyText = payload.reply.trim();
        const modelName =
          typeof payload.model === "string" && payload.model.trim()
            ? payload.model.trim()
            : "gemini";
        const usedMemoryCount =
          typeof payload.usedMemoryCount === "number" ? payload.usedMemoryCount : 0;
        const extractedMemories = Array.isArray(payload.extractedMemories)
          ? (payload.extractedMemories as ExtractedMemorySummary[])
          : [];

        setGeminiStatus("connected");

        const assistantMsg: ChatMessage = {
          id: nextId("msg"),
          role: "assistant",
          content: replyText,
          timestamp: currentTimestamp(),
          isDemoResponse: false,
          provider: "gemini",
          model: modelName,
          usedMemoryCount,
          extractedMemories,
          demoNote: `Live Gemini Response • ${modelName}`,
        };

        setMessages((prev) => [...prev, assistantMsg]);
        logActivity(
          "chat",
          "Gemini Response Received",
          `Received live response from ${modelName}${usedMemoryCount > 0 ? ` (${usedMemoryCount} memory context item${usedMemoryCount === 1 ? "" : "s"})` : ""}.`,
        );

        if (extractedMemories.length > 0) {
          logActivity(
            "memory",
            "Memories Extracted",
            `Saved ${extractedMemories.map((item) => item.title).join(", ")}.`,
          );
          void loadMemories();
        }

        speakIfEnabled(replyText);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        const readableError =
          error instanceof Error && error.message.trim()
            ? error.message.trim()
            : "Unable to reach /api/chat. Verify the server is running and try again.";

        setGeminiStatus("error");
        setChatError(readableError);

        const errorMsg: ChatMessage = {
          id: nextId("msg"),
          role: "assistant",
          content: readableError,
          timestamp: currentTimestamp(),
          isDemoResponse: false,
          isError: true,
          demoNote: "API Error • No response returned by Gemini",
        };

        setMessages((prev) => [...prev, errorMsg]);
        logActivity("chat", "Gemini Request Failed", readableError);
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        inFlightRef.current = false;
        setIsProcessing(false);
      }
    },
    [
      currentTimestamp,
      geminiStatus,
      isMuted,
      loadMemories,
      logActivity,
      memoryEntries,
      messages,
      nextId,
      settings.autoMemoryExtraction,
      speakIfEnabled,
      speechSupported,
    ],
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if recognition already ended
      }
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const startListening = useCallback(() => {
    if (isMuted) {
      setVoiceError("Audio is muted. Unmute first before starting voice capture.");
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError(
        "Web Speech Recognition is not supported in this browser. Use the fallback prompt triggers below.",
      );
      return;
    }

    setVoiceError(null);
    setInterimTranscript("");

    try {
      const recognition = new Ctor();
      recognition.lang = settings.voiceLanguage;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        logActivity(
          "voice",
          "Microphone Listening Started",
          `Listening with locale ${settings.voiceLanguage}.`,
        );
      };

      recognition.onresult = (event) => {
        let interim = "";
        let finalText = "";

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcript = result[0]?.transcript ?? "";
          if (result.isFinal) {
            finalText += transcript;
          } else {
            interim += transcript;
          }
        }

        if (interim) {
          setInterimTranscript(interim.trim());
        }

        if (finalText.trim()) {
          const cleanFinal = finalText.trim();
          setLastTranscript(cleanFinal);
          setInterimTranscript("");
          handleSendMessage(cleanFinal, "voice");
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        setInterimTranscript("");
        const message = mapSpeechError(event.error);
        setVoiceError(message);
        logActivity("voice", "Voice Capture Notice", message);
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript("");
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError(
        "Unable to initialize browser microphone capture. Check permissions and try again.",
      );
    }
  }, [handleSendMessage, isMuted, logActivity, settings.voiceLanguage]);

  const handleToggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (nextMuted) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort errors
        }
      }
      setIsListening(false);
      setInterimTranscript("");
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    }

    logActivity(
      "settings",
      nextMuted ? "Assistant Audio Muted" : "Assistant Audio Unmuted",
      nextMuted
        ? "Voice input and speech synthesis paused."
        : "Audio channel restored to standby.",
    );
  }, [isMuted, logActivity]);

  const handleSimulateVoicePrompt = useCallback(
    (samplePrompt: string) => {
      setVoiceError(null);
      setLastTranscript(samplePrompt);
      handleSendMessage(samplePrompt, "voice");
    },
    [handleSendMessage],
  );

  const handleClearChat = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (replyTimeoutRef.current !== null) {
      window.clearTimeout(replyTimeoutRef.current);
      replyTimeoutRef.current = null;
    }
    inFlightRef.current = false;
    setIsProcessing(false);
    setChatError(null);
    setMessages([
      {
        id: nextId("msg"),
        role: "assistant",
        content: "Chat log cleared. ULTRON AI console is ready.",
        timestamp: currentTimestamp(),
        isDemoResponse: true,
        provider: "local-demo",
        demoNote: "Local Notice • Session chat history reset",
      },
    ]);
    logActivity("chat", "Chat Log Cleared", "Reset conversation history.");
  }, [currentTimestamp, logActivity, nextId]);

  const handleCreateMemory = useCallback(
    async (input: MemoryMutationInput): Promise<boolean> => {
      setMemoryStatus("saving");
      setMemoryError(null);
      try {
        const response = await fetch("/api/memory", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const payload = (await response.json().catch(() => null)) as {
          entry?: MemoryEntry;
          action?: "created" | "updated" | "unchanged";
          error?: string;
        } | null;

        if (!response.ok || !payload?.entry) {
          throw new Error(payload?.error || "Failed to save persistent memory.");
        }

        await loadMemories();
        logActivity(
          "memory",
          payload.action === "updated"
            ? "Memory Updated"
            : payload.action === "unchanged"
              ? "Duplicate Memory Prevented"
              : "Memory Saved",
          `${payload.entry.category}: "${payload.entry.title}"`,
        );
        return true;
      } catch (error) {
        setMemoryStatus("error");
        setMemoryError(
          error instanceof Error ? error.message : "Failed to save persistent memory.",
        );
        return false;
      }
    },
    [loadMemories, logActivity],
  );

  const handleUpdateMemory = useCallback(
    async (id: string, input: MemoryUpdateInput): Promise<boolean> => {
      setMemoryStatus("saving");
      setMemoryError(null);
      try {
        const response = await fetch(`/api/memory/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const payload = (await response.json().catch(() => null)) as {
          entry?: MemoryEntry;
          error?: string;
        } | null;

        if (!response.ok || !payload?.entry) {
          throw new Error(payload?.error || "Failed to update memory.");
        }

        setMemoryEntries((prev) =>
          prev.map((item) => (item.id === id ? payload.entry! : item)),
        );
        setMemoryStatus("ready");
        logActivity(
          "memory",
          "Memory Updated",
          `Updated "${payload.entry.title}".`,
        );
        return true;
      } catch (error) {
        setMemoryStatus("error");
        setMemoryError(error instanceof Error ? error.message : "Failed to update memory.");
        return false;
      }
    },
    [logActivity],
  );

  const handleDeleteMemory = useCallback(
    async (id: string): Promise<void> => {
      setMemoryStatus("saving");
      setMemoryError(null);
      try {
        const targetTitle =
          memoryEntries.find((entry) => entry.id === id)?.title ?? id;
        const response = await fetch(`/api/memory/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        const payload = (await response.json().catch(() => null)) as {
          deleted?: boolean;
          error?: string;
        } | null;

        if (!response.ok || !payload?.deleted) {
          throw new Error(payload?.error || "Failed to delete memory.");
        }

        setMemoryEntries((prev) => prev.filter((item) => item.id !== id));
        setMemoryStatus("ready");
        logActivity("memory", "Memory Deleted", `Removed "${targetTitle}".`);
      } catch (error) {
        setMemoryStatus("error");
        setMemoryError(error instanceof Error ? error.message : "Failed to delete memory.");
      }
    },
    [logActivity, memoryEntries],
  );

  const handleClearAllMemories = useCallback(async (): Promise<void> => {
    setMemoryStatus("saving");
    setMemoryError(null);
    try {
      const response = await fetch("/api/memory", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      const payload = (await response.json().catch(() => null)) as {
        clearedCount?: number;
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error || "Failed to clear persistent memories.");
      }

      setMemoryEntries([]);
      setMemoryStatus("ready");
      logActivity(
        "memory",
        "All Memories Cleared",
        `Cleared ${payload?.clearedCount ?? 0} persistent memory entries.`,
      );
    } catch (error) {
      setMemoryStatus("error");
      setMemoryError(
        error instanceof Error ? error.message : "Failed to clear persistent memories.",
      );
    }
  }, [logActivity]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<UltronSettings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      const changedKeys = Object.keys(patch).join(", ");
      logActivity(
        "settings",
        "Preferences Updated",
        `Updated local ULTRON setting (${changedKeys}).`,
      );
    },
    [logActivity],
  );

  const handleInspectIntegration = useCallback(
    (integration: IntegrationDescriptor) => {
      setActiveSection("chat");
      handleSendMessage(
        `Inspect ${integration.name} integration readiness`,
        "quick-action",
      );
    },
    [handleSendMessage],
  );

  const quickActions: QuickActionItem[] = useMemo(
    () => [
      {
        id: "qa-diagnostics",
        label: "Run System Diagnostics",
        description: "Verify local core, audio & slot status",
        onTrigger: () => handleSendMessage("Run system diagnostics", "quick-action"),
      },
      {
        id: "qa-integrations",
        label: "Inspect Integrations",
        description: "Check Gemini, ElevenLabs, Calendar & YouTube",
        onTrigger: () =>
          handleSendMessage("Check integration readiness", "quick-action"),
      },
      {
        id: "qa-memory",
        label: "Summarize Memory",
        description: "Inspect persistent memory store status",
        onTrigger: () => handleSendMessage("Summarize persistent memory", "quick-action"),
      },
      {
        id: "qa-voice",
        label: isListening ? "Stop Voice Capture" : "Test Voice Channel",
        description: speechSupported
          ? "Toggle microphone speech recognition"
          : "Run simulated voice command fallback",
        onTrigger: () => {
          if (speechSupported && !isMuted) {
            handleToggleListening();
          } else {
            handleSimulateVoicePrompt("Test voice channel readiness");
          }
        },
      },
    ],
    [
      handleSendMessage,
      handleSimulateVoicePrompt,
      handleToggleListening,
      isListening,
      isMuted,
      speechSupported,
    ],
  );

  // Clean up speech recognition, in-flight requests, and timers on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
      if (replyTimeoutRef.current !== null) {
        window.clearTimeout(replyTimeoutRef.current);
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Close mobile drawer on Escape key
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const coreStatus: CoreStatus = isMuted
    ? "muted"
    : isProcessing
      ? "processing"
      : isListening
        ? "listening"
        : "online";

  const voiceStatus: VoiceStatus = isMuted
    ? "muted"
    : voiceError
      ? "error"
      : !speechSupported
        ? "unsupported"
        : isListening
          ? "listening"
          : isProcessing
            ? "processing"
            : "idle";

  const { greeting, formattedDate, formattedTime } = useMemo(() => {
    if (epochSeconds === 0) {
      return {
        greeting: "Welcome",
        formattedDate: "Local System Date",
        formattedTime: "",
      };
    }
    const now = new Date(epochSeconds * 1000);
    return {
      greeting: formatGreeting(now.getHours()),
      formattedDate: now.toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
      formattedTime: now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    };
  }, [epochSeconds]);

  const liveIntegrations = useMemo<IntegrationDescriptor[]>(
    () =>
      INTEGRATION_REGISTRY.map((item) => {
        if (item.id !== "gemini") return item;
        if (geminiStatus === "connected") {
          return {
            ...item,
            status: "connected",
            statusLabel: "Connected",
            description:
              "Verified live connection via server-side POST /api/chat using @google/genai.",
          };
        }
        if (geminiStatus === "error") {
          return {
            ...item,
            status: "error",
            statusLabel: "Error",
            description:
              "Last request to POST /api/chat failed. Verify server configuration and GEMINI_API_KEY.",
          };
        }
        return item;
      }),
    [geminiStatus],
  );

  const connectedServicesCount = 1 + (geminiStatus === "connected" ? 1 : 0);
  const totalServicesCount = liveIntegrations.length;

  return (
    <div className="aurora-canvas-bg flex min-h-screen bg-[#0B1020] text-[#F1F5F9]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        geminiStatus={geminiStatus}
        connectedServicesCount={connectedServicesCount}
        totalServicesCount={totalServicesCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activeSection={activeSection}
          coreStatus={coreStatus}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          greeting={greeting}
          formattedDate={formattedDate}
          formattedTime={formattedTime}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          {activeSection === "dashboard" && (
            <div className="space-y-5 lg:space-y-6">
              <SystemOverviewCards
                geminiStatus={geminiStatus}
                voiceStatus={voiceStatus}
                isMuted={isMuted}
                memoryCount={memoryEntries.length}
                memoryStatus={memoryStatus}
                connectedServicesCount={connectedServicesCount}
                totalServicesCount={totalServicesCount}
                compactMetrics={settings.compactMetrics}
              />

              {/* Primary Command Stage: AI Core Centerpiece + Voice + Chat */}
              <div className="grid grid-cols-1 gap-5 lg:gap-6 xl:grid-cols-12">
                <div className="space-y-5 lg:space-y-6 xl:col-span-5">
                  <AiCore
                    coreStatus={coreStatus}
                    geminiStatus={geminiStatus}
                    wakeAnimationEnabled={settings.wakeAnimationEnabled}
                    isListening={isListening}
                    isMuted={isMuted}
                    onQuickPulseMic={() => {
                      if (speechSupported && !isMuted) {
                        handleToggleListening();
                      } else {
                        setActiveSection("voice");
                      }
                    }}
                    onNavigateChat={() => setActiveSection("chat")}
                  />

                  <VoiceAssistantPanel
                    voiceStatus={voiceStatus}
                    speechSupported={speechSupported}
                    isMuted={isMuted}
                    interimTranscript={interimTranscript}
                    lastTranscript={lastTranscript}
                    voiceError={voiceError}
                    onToggleListening={handleToggleListening}
                    onToggleMute={handleToggleMute}
                    onSimulateVoicePrompt={handleSimulateVoicePrompt}
                  />
                </div>

                <div className="flex flex-col gap-5 lg:gap-6 xl:col-span-7">
                  <AiChatPanel
                    messages={messages}
                    isProcessing={isProcessing}
                    geminiStatus={geminiStatus}
                    chatError={chatError}
                    onDismissError={() => setChatError(null)}
                    onSendMessage={handleSendMessage}
                    onClearChat={handleClearChat}
                    onOpenMemory={() => setActiveSection("memory")}
                  />

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
                    <QuickActionsPanel actions={quickActions} />
                    <RecentActivityPanel activities={activities} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === "chat" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <AiChatPanel
                  messages={messages}
                  isProcessing={isProcessing}
                  geminiStatus={geminiStatus}
                  chatError={chatError}
                  onDismissError={() => setChatError(null)}
                  onSendMessage={handleSendMessage}
                  onClearChat={handleClearChat}
                  onOpenMemory={() => setActiveSection("memory")}
                  expanded
                />
              </div>
              <div className="space-y-6 lg:col-span-4">
                <QuickActionsPanel actions={quickActions} />
                <RecentActivityPanel activities={activities} />
              </div>
            </div>
          )}

          {activeSection === "voice" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <AiCore
                  coreStatus={coreStatus}
                  geminiStatus={geminiStatus}
                  wakeAnimationEnabled={settings.wakeAnimationEnabled}
                  isListening={isListening}
                  isMuted={isMuted}
                  onQuickPulseMic={handleToggleListening}
                  onNavigateChat={() => setActiveSection("chat")}
                />
              </div>
              <div className="space-y-6 lg:col-span-7">
                <VoiceAssistantPanel
                  voiceStatus={voiceStatus}
                  speechSupported={speechSupported}
                  isMuted={isMuted}
                  interimTranscript={interimTranscript}
                  lastTranscript={lastTranscript}
                  voiceError={voiceError}
                  onToggleListening={handleToggleListening}
                  onToggleMute={handleToggleMute}
                  onSimulateVoicePrompt={handleSimulateVoicePrompt}
                />
                <RecentActivityPanel activities={activities} />
              </div>
            </div>
          )}

          {activeSection === "memory" && (
            <MemoryPanel
              entries={memoryEntries}
              status={memoryStatus}
              error={memoryError}
              autoExtractionEnabled={settings.autoMemoryExtraction}
              onToggleAutoExtraction={() =>
                handleUpdateSettings({
                  autoMemoryExtraction: !settings.autoMemoryExtraction,
                })
              }
              onDismissError={() => setMemoryError(null)}
              onRefresh={() => void loadMemories()}
              onCreateMemory={handleCreateMemory}
              onUpdateMemory={handleUpdateMemory}
              onDeleteMemory={handleDeleteMemory}
              onClearAllMemories={handleClearAllMemories}
            />
          )}

          {activeSection === "integrations" && (
            <IntegrationsView
              integrations={liveIntegrations}
              onInspectIntegration={handleInspectIntegration}
            />
          )}

          {activeSection === "settings" && (
            <SettingsView
              settings={settings}
              isMuted={isMuted}
              onUpdateSettings={handleUpdateSettings}
              onToggleMute={handleToggleMute}
            />
          )}
        </main>
      </div>
    </div>
  );
}
