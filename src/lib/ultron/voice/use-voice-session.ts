"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ActivityItem, BrowserVoiceOption, UltronSettings } from "../types";
import { BrowserSpeechToTextAdapter } from "./stt-adapter";
import { BrowserTextToSpeechAdapter, formatTextForSpeech } from "./tts-adapter";

function subscribeNoop() {
  return () => {};
}

function getSttSupportSnapshot(): boolean {
  return new BrowserSpeechToTextAdapter().isSupported();
}

function getTtsSupportSnapshot(): boolean {
  return new BrowserTextToSpeechAdapter().isSupported();
}

function getServerFalseSnapshot(): boolean {
  return false;
}

interface UseVoiceSessionParams {
  isMuted: boolean;
  isProcessing: boolean;
  settings: UltronSettings;
  onTranscriptReady: (transcript: string) => void;
  onLogActivity: (
    category: ActivityItem["category"],
    title: string,
    detail: string,
  ) => void;
}

export interface VoiceSessionController {
  speechSupported: boolean;
  ttsSupported: boolean;
  availableVoices: BrowserVoiceOption[];
  isListening: boolean;
  isSpeaking: boolean;
  interimTranscript: string;
  lastTranscript: string;
  spokenPreview: string;
  voiceError: string | null;
  startListening: () => void;
  stopListening: () => void;
  toggleListening: () => void;
  speakReply: (
    text: string,
    options?: { fromVoiceTurn?: boolean; bypassReadoutSetting?: boolean },
  ) => void;
  stopSpeaking: () => void;
  abortAll: () => void;
  clearError: () => void;
  setSimulatedTranscript: (text: string) => void;
}

const CONTINUOUS_RESUME_DELAY_MS = 400;

export function useVoiceSession({
  isMuted,
  isProcessing,
  settings,
  onTranscriptReady,
  onLogActivity,
}: UseVoiceSessionParams): VoiceSessionController {
  const speechSupported = useSyncExternalStore(
    subscribeNoop,
    getSttSupportSnapshot,
    getServerFalseSnapshot,
  );
  const ttsSupported = useSyncExternalStore(
    subscribeNoop,
    getTtsSupportSnapshot,
    getServerFalseSnapshot,
  );

  const [availableVoices, setAvailableVoices] = useState<BrowserVoiceOption[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [lastTranscript, setLastTranscript] = useState("");
  const [spokenPreview, setSpokenPreview] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const sttRef = useRef<BrowserSpeechToTextAdapter | null>(null);
  const ttsRef = useRef<BrowserTextToSpeechAdapter | null>(null);
  const autoResumeTimerRef = useRef<number | null>(null);
  const lastTurnWasVoiceRef = useRef(false);

  const isMutedRef = useRef(isMuted);
  const isProcessingRef = useRef(isProcessing);
  const settingsRef = useRef(settings);
  const onTranscriptReadyRef = useRef(onTranscriptReady);
  const onLogActivityRef = useRef(onLogActivity);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isProcessingRef.current = isProcessing;
  }, [isProcessing]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    onTranscriptReadyRef.current = onTranscriptReady;
  }, [onTranscriptReady]);

  useEffect(() => {
    onLogActivityRef.current = onLogActivity;
  }, [onLogActivity]);

  const getStt = useCallback(() => {
    if (!sttRef.current) {
      sttRef.current = new BrowserSpeechToTextAdapter();
    }
    return sttRef.current;
  }, []);

  const getTts = useCallback(() => {
    if (!ttsRef.current) {
      ttsRef.current = new BrowserTextToSpeechAdapter();
    }
    return ttsRef.current;
  }, []);

  const clearAutoResumeTimer = useCallback(() => {
    if (autoResumeTimerRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(autoResumeTimerRef.current);
      autoResumeTimerRef.current = null;
    }
  }, []);

  // Load available browser TTS voices and subscribe to voiceschanged
  useEffect(() => {
    const tts = getTts();
    if (!tts.isSupported()) return;

    let cancelled = false;
    const syncVoices = () => {
      if (cancelled) return;
      const loaded = tts.getVoices();
      setAvailableVoices(loaded);
    };

    const initTimer = window.setTimeout(syncVoices, 0);
    const unsubscribe = tts.onVoicesChanged(syncVoices);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      unsubscribe();
    };
  }, [getTts]);

  const stopSpeaking = useCallback(() => {
    clearAutoResumeTimer();
    lastTurnWasVoiceRef.current = false;
    getTts().stop();
    setIsSpeaking(false);
    setSpokenPreview("");
  }, [clearAutoResumeTimer, getTts]);

  const startListening = useCallback(() => {
    clearAutoResumeTimer();

    if (isMutedRef.current) {
      setVoiceError("Audio is muted. Unmute first before starting voice capture.");
      return;
    }

    if (isProcessingRef.current) {
      setVoiceError("ULTRON is currently thinking. Wait for the reply or cancel first.");
      return;
    }

    const stt = getStt();
    if (!stt.isSupported()) {
      setVoiceError(
        "Web Speech Recognition is not supported in this browser. Use the fallback prompt triggers below.",
      );
      return;
    }

    // Barge-in: stop ongoing TTS before opening the microphone
    getTts().stop();
    setIsSpeaking(false);
    setSpokenPreview("");
    setVoiceError(null);
    setInterimTranscript("");

    const currentSettings = settingsRef.current;
    stt.start(
      {
        lang: currentSettings.voiceLanguage,
        pauseCommitMs: currentSettings.speechPauseMs,
      },
      {
        onStart: () => {
          setIsListening(true);
          onLogActivityRef.current(
            "voice",
            "Microphone Listening Started",
            `Listening with locale ${currentSettings.voiceLanguage}.`,
          );
        },
        onInterim: (text) => {
          setInterimTranscript(text);
        },
        onFinal: (finalText) => {
          setLastTranscript(finalText);
          setInterimTranscript("");
          if (!isProcessingRef.current) {
            lastTurnWasVoiceRef.current = true;
            onTranscriptReadyRef.current(finalText);
          }
        },
        onError: (message) => {
          lastTurnWasVoiceRef.current = false;
          setIsListening(false);
          setInterimTranscript("");
          setVoiceError(message);
          onLogActivityRef.current("voice", "Voice Capture Notice", message);
        },
        onEnd: () => {
          setIsListening(false);
          setInterimTranscript("");
        },
      },
    );
  }, [clearAutoResumeTimer, getStt, getTts]);

  const stopListening = useCallback(() => {
    clearAutoResumeTimer();
    lastTurnWasVoiceRef.current = false;
    getStt().stop();
    setIsListening(false);
    setInterimTranscript("");
  }, [clearAutoResumeTimer, getStt]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const speakReply = useCallback(
    (
      text: string,
      options?: { fromVoiceTurn?: boolean; bypassReadoutSetting?: boolean },
    ) => {
      clearAutoResumeTimer();
      const currentSettings = settingsRef.current;

      if (isMutedRef.current) return;
      if (!options?.bypassReadoutSetting && !currentSettings.speechReadoutEnabled) {
        lastTurnWasVoiceRef.current = false;
        return;
      }

      const tts = getTts();
      if (!tts.isSupported()) {
        if (options?.bypassReadoutSetting) {
          setVoiceError("Browser speech synthesis is not supported in this browser.");
        }
        return;
      }

      // Stop mic before speaking so TTS doesn't leak into STT
      getStt().abort();
      setIsListening(false);
      setInterimTranscript("");

      const cleanPreview = formatTextForSpeech(text);
      if (!cleanPreview) return;

      lastTurnWasVoiceRef.current = Boolean(options?.fromVoiceTurn);
      setVoiceError(null);

      tts.speak(
        text,
        {
          lang: currentSettings.voiceLanguage,
          voiceURI: currentSettings.voiceURI || undefined,
          rate: currentSettings.speechRate,
          pitch: currentSettings.speechPitch,
        },
        {
          onStart: () => {
            setIsSpeaking(true);
            setSpokenPreview(cleanPreview);
          },
          onStop: () => {
            lastTurnWasVoiceRef.current = false;
            setIsSpeaking(false);
            setSpokenPreview("");
            onLogActivityRef.current(
              "voice",
              "Speech Interrupted",
              "Stopped ULTRON voice playback.",
            );
          },
          onEnd: () => {
            setIsSpeaking(false);
            setSpokenPreview("");

            const shouldAutoListen =
              settingsRef.current.continuousConversation &&
              lastTurnWasVoiceRef.current &&
              !isMutedRef.current &&
              !isProcessingRef.current &&
              getStt().isSupported();

            lastTurnWasVoiceRef.current = false;

            if (shouldAutoListen) {
              autoResumeTimerRef.current = window.setTimeout(() => {
                if (
                  settingsRef.current.continuousConversation &&
                  !isMutedRef.current &&
                  !isProcessingRef.current
                ) {
                  startListening();
                }
              }, CONTINUOUS_RESUME_DELAY_MS);
            }
          },
          onError: (message) => {
            lastTurnWasVoiceRef.current = false;
            setIsSpeaking(false);
            setSpokenPreview("");
            setVoiceError(message);
            onLogActivityRef.current("voice", "Speech Output Notice", message);
          },
        },
      );
    },
    [clearAutoResumeTimer, getStt, getTts, startListening],
  );

  const abortAll = useCallback(() => {
    clearAutoResumeTimer();
    lastTurnWasVoiceRef.current = false;
    getStt().abort();
    getTts().stop();
    setIsListening(false);
    setIsSpeaking(false);
    setInterimTranscript("");
    setSpokenPreview("");
  }, [clearAutoResumeTimer, getStt, getTts]);

  const clearError = useCallback(() => {
    setVoiceError(null);
  }, []);

  const setSimulatedTranscript = useCallback((text: string) => {
    setVoiceError(null);
    setLastTranscript(text);
  }, []);

  // Release all audio/timer resources on unmount
  useEffect(() => {
    return () => {
      if (autoResumeTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(autoResumeTimerRef.current);
      }
      sttRef.current?.abort();
      ttsRef.current?.stop();
    };
  }, []);

  return {
    speechSupported,
    ttsSupported,
    availableVoices,
    isListening,
    isSpeaking,
    interimTranscript,
    lastTranscript,
    spokenPreview,
    voiceError,
    startListening,
    stopListening,
    toggleListening,
    speakReply,
    stopSpeaking,
    abortAll,
    clearError,
    setSimulatedTranscript,
  };
}
