import type {
  BrowserVoiceOption,
  TextToSpeechAdapter,
  TextToSpeechCallbacks,
  TextToSpeechOptions,
} from "../types";

const MAX_CHUNK_LENGTH = 180;

/**
 * Converts markdown-formatted assistant replies into clean, natural spoken prose.
 */
export function formatTextForSpeech(rawText: string): string {
  return rawText
    .replace(/```[\s\S]*?```/g, " Code snippet omitted. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/(\*\*|__|\*|_|~~)/g, "")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n+/g, ". ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits spoken prose into sentence/clause chunks under MAX_CHUNK_LENGTH so
 * browser SpeechSynthesis plays long Gemini responses reliably without stalling.
 */
export function splitSpeechChunks(text: string, maxLength = MAX_CHUNK_LENGTH): string[] {
  const clean = text.trim();
  if (!clean) return [];

  const sentences = clean.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    if (trimmed.length <= maxLength) {
      chunks.push(trimmed);
      continue;
    }

    const clauses = trimmed.split(/(?<=[,;:])\s+/);
    let current = "";
    for (const clause of clauses) {
      if (!clause) continue;
      if (current && current.length + 1 + clause.length > maxLength) {
        chunks.push(current.trim());
        current = clause;
      } else if (clause.length > maxLength) {
        if (current) {
          chunks.push(current.trim());
          current = "";
        }
        const words = clause.split(/\s+/);
        for (const word of words) {
          if (current && current.length + 1 + word.length > maxLength) {
            chunks.push(current.trim());
            current = word;
          } else {
            current = current ? `${current} ${word}` : word;
          }
        }
      } else {
        current = current ? `${current} ${clause}` : clause;
      }
    }
    if (current.trim()) {
      chunks.push(current.trim());
    }
  }

  return chunks;
}

function resolveSpeechVoice(
  voices: SpeechSynthesisVoice[],
  voiceURI: string | undefined,
  lang: string,
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  if (voiceURI) {
    const exactURI = voices.find((v) => v.voiceURI === voiceURI);
    if (exactURI) return exactURI;
  }

  const normalizedLang = lang.toLowerCase();
  const langPrefix = normalizedLang.split("-")[0];

  const exactLang = voices.find((v) => v.lang.toLowerCase() === normalizedLang);
  if (exactLang) return exactLang;

  const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
  if (prefixMatch) return prefixMatch;

  return voices.find((v) => v.default) ?? voices[0] ?? null;
}

/**
 * Browser Web Speech API Text-to-Speech adapter with chunked queuing,
 * generation-ID overlap protection, and voice discovery.
 */
export class BrowserTextToSpeechAdapter implements TextToSpeechAdapter {
  private generationId = 0;
  private isSpeakingActive = false;
  private activeCallbacks: TextToSpeechCallbacks | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;

  isSupported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  getVoices(): BrowserVoiceOption[] {
    if (!this.isSupported()) return [];
    try {
      const voices = window.speechSynthesis.getVoices();
      return voices.map((voice) => ({
        voiceURI: voice.voiceURI,
        name: voice.name,
        lang: voice.lang,
        localService: voice.localService,
        default: voice.default,
      }));
    } catch {
      return [];
    }
  }

  onVoicesChanged(listener: () => void): () => void {
    if (!this.isSupported()) return () => {};
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", listener);
      return () => synth.removeEventListener("voiceschanged", listener);
    }
    synth.onvoiceschanged = listener;
    return () => {
      if (synth.onvoiceschanged === listener) {
        synth.onvoiceschanged = null;
      }
    };
  }

  private cancelNative(notifyStop: boolean): void {
    this.generationId += 1;
    const wasSpeaking = this.isSpeakingActive;
    const callbacks = this.activeCallbacks;

    this.isSpeakingActive = false;
    this.activeCallbacks = null;
    if (this.activeUtterance) {
      this.activeUtterance.onstart = null;
      this.activeUtterance.onend = null;
      this.activeUtterance.onerror = null;
      this.activeUtterance = null;
    }

    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation failures
      }
    }

    if (notifyStop && wasSpeaking) {
      callbacks?.onStop?.();
    }
  }

  stop(): void {
    this.cancelNative(true);
  }

  speak(text: string, options: TextToSpeechOptions, callbacks?: TextToSpeechCallbacks): void {
    this.cancelNative(false);

    if (!this.isSupported()) {
      callbacks?.onError?.("Browser speech synthesis is not supported in this browser.");
      return;
    }

    const spokenText = formatTextForSpeech(text);
    const chunks = splitSpeechChunks(spokenText);
    if (chunks.length === 0) {
      callbacks?.onEnd?.();
      return;
    }

    const currentGeneration = this.generationId;
    this.activeCallbacks = callbacks ?? null;

    let voices: SpeechSynthesisVoice[] = [];
    try {
      voices = window.speechSynthesis.getVoices();
    } catch {
      voices = [];
    }
    const selectedVoice = resolveSpeechVoice(voices, options.voiceURI, options.lang);
    const clampedRate = Math.max(0.6, Math.min(options.rate || 1.0, 1.6));
    const clampedPitch = Math.max(0.5, Math.min(options.pitch || 1.0, 1.5));

    const playChunk = (index: number) => {
      if (this.generationId !== currentGeneration) return;

      if (index >= chunks.length) {
        this.isSpeakingActive = false;
        this.activeUtterance = null;
        const doneCb = this.activeCallbacks;
        this.activeCallbacks = null;
        doneCb?.onEnd?.();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      utterance.lang = options.lang || "en-US";
      utterance.rate = clampedRate;
      utterance.pitch = clampedPitch;
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.onstart = () => {
        if (this.generationId !== currentGeneration) return;
        if (!this.isSpeakingActive) {
          this.isSpeakingActive = true;
          this.activeCallbacks?.onStart?.();
        }
      };

      utterance.onend = () => {
        if (this.generationId !== currentGeneration) return;
        playChunk(index + 1);
      };

      utterance.onerror = (event) => {
        if (this.generationId !== currentGeneration) return;
        // Ignore expected cancellations triggered by stop()/barge-in
        if (event.error === "canceled" || event.error === "interrupted") {
          return;
        }
        this.isSpeakingActive = false;
        this.activeUtterance = null;
        const errCb = this.activeCallbacks;
        this.activeCallbacks = null;
        errCb?.onError?.(`Speech playback failed (${event.error || "unknown"}).`);
      };

      this.activeUtterance = utterance;
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        if (this.generationId !== currentGeneration) return;
        this.isSpeakingActive = false;
        this.activeUtterance = null;
        const errCb = this.activeCallbacks;
        this.activeCallbacks = null;
        errCb?.onError?.("Unable to start browser speech playback.");
      }
    };

    playChunk(0);
  }
}
