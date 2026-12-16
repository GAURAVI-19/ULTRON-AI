import type {
  SpeechToTextAdapter,
  SpeechToTextCallbacks,
  SpeechToTextOptions,
} from "../types";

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
  onnomatch: (() => void) | null;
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

export function mapSpeechErrorCode(errorCode: string): string {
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
    case "nomatch":
      return "Could not match spoken audio clearly. Please try speaking again.";
    default:
      return `Voice recognition encountered an issue (${errorCode}).`;
  }
}

/**
 * Browser Web Speech API Speech-to-Text adapter.
 * Uses continuous recognition with a silence-pause debounce timer so natural
 * mid-sentence pauses do not prematurely cut off multi-clause commands.
 */
export class BrowserSpeechToTextAdapter implements SpeechToTextAdapter {
  private recognition: SpeechRecognitionInstance | null = null;
  private pauseTimer: number | null = null;
  private finalSegments: string[] = [];
  private latestInterim = "";
  private committed = false;
  private aborted = false;
  private activeCallbacks: SpeechToTextCallbacks | null = null;

  isSupported(): boolean {
    return getSpeechRecognitionCtor() !== null;
  }

  private clearPauseTimer(): void {
    if (this.pauseTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  private detachHandlers(instance: SpeechRecognitionInstance | null): void {
    if (!instance) return;
    instance.onstart = null;
    instance.onresult = null;
    instance.onerror = null;
    instance.onend = null;
    instance.onnomatch = null;
  }

  private getBufferedTranscript(): string {
    return [...this.finalSegments, this.latestInterim]
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  private flushCommitAndStop(): void {
    if (this.committed || this.aborted) return;
    this.clearPauseTimer();

    const transcript = this.getBufferedTranscript();
    const callbacks = this.activeCallbacks;
    const instance = this.recognition;

    this.committed = true;
    this.recognition = null;
    this.activeCallbacks = null;
    this.finalSegments = [];
    this.latestInterim = "";

    this.detachHandlers(instance);
    if (instance) {
      try {
        instance.stop();
      } catch {
        // Ignore stop error if recognition already ended
      }
    }

    if (transcript) {
      callbacks?.onFinal?.(transcript);
    }
    callbacks?.onEnd?.();
  }

  start(options: SpeechToTextOptions, callbacks: SpeechToTextCallbacks): void {
    // Ensure any previous session is torn down cleanly first
    this.abort();

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      callbacks.onError?.(
        "Web Speech Recognition is not supported in this browser.",
        "unsupported",
      );
      return;
    }

    this.committed = false;
    this.aborted = false;
    this.finalSegments = [];
    this.latestInterim = "";
    this.activeCallbacks = callbacks;

    const pauseMs = Math.max(450, Math.min(options.pauseCommitMs || 1200, 3500));

    try {
      const instance = new Ctor();
      instance.lang = options.lang || "en-US";
      instance.continuous = true;
      instance.interimResults = true;
      instance.maxAlternatives = 1;

      instance.onstart = () => {
        if (this.aborted || this.recognition !== instance) return;
        callbacks.onStart?.();
      };

      instance.onresult = (event) => {
        if (this.aborted || this.committed || this.recognition !== instance) return;

        const rebuiltFinals: string[] = [];
        let interim = "";

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = (result[0]?.transcript ?? "").trim();
          if (!text) continue;
          if (result.isFinal) {
            rebuiltFinals.push(text);
          } else {
            interim += (interim ? " " : "") + text;
          }
        }

        this.finalSegments = rebuiltFinals;
        this.latestInterim = interim.trim();

        const preview = this.getBufferedTranscript();
        if (preview) {
          callbacks.onInterim?.(preview);
          this.clearPauseTimer();
          this.pauseTimer = window.setTimeout(() => {
            this.flushCommitAndStop();
          }, pauseMs);
        }
      };

      instance.onnomatch = () => {
        if (this.aborted || this.committed || this.recognition !== instance) return;
        this.clearPauseTimer();
        this.detachHandlers(instance);
        this.recognition = null;
        this.activeCallbacks = null;
        callbacks.onError?.(mapSpeechErrorCode("nomatch"), "nomatch");
        callbacks.onEnd?.();
      };

      instance.onerror = (event) => {
        if (this.aborted || this.recognition !== instance) return;
        this.clearPauseTimer();
        this.detachHandlers(instance);
        this.recognition = null;
        this.activeCallbacks = null;

        if (event.error === "aborted") {
          callbacks.onEnd?.();
          return;
        }

        callbacks.onError?.(mapSpeechErrorCode(event.error), event.error);
        callbacks.onEnd?.();
      };

      instance.onend = () => {
        if (this.aborted || this.recognition !== instance) return;
        // Flush any buffered speech if the browser ended recognition before the pause timer
        this.flushCommitAndStop();
      };

      this.recognition = instance;
      instance.start();
    } catch {
      this.clearPauseTimer();
      this.recognition = null;
      this.activeCallbacks = null;
      callbacks.onError?.(
        "Unable to initialize browser microphone capture. Check permissions and try again.",
        "init-failed",
      );
      callbacks.onEnd?.();
    }
  }

  stop(): void {
    if (!this.recognition) return;
    if (this.getBufferedTranscript()) {
      this.flushCommitAndStop();
      return;
    }

    this.clearPauseTimer();
    const instance = this.recognition;
    const callbacks = this.activeCallbacks;
    this.committed = true;
    this.recognition = null;
    this.activeCallbacks = null;
    this.detachHandlers(instance);

    try {
      instance.stop();
    } catch {
      // Ignore stop error if already stopped
    }
    callbacks?.onEnd?.();
  }

  abort(): void {
    this.clearPauseTimer();
    this.aborted = true;
    this.committed = true;
    this.finalSegments = [];
    this.latestInterim = "";

    const instance = this.recognition;
    this.recognition = null;
    this.activeCallbacks = null;

    this.detachHandlers(instance);
    if (instance) {
      try {
        instance.abort();
      } catch {
        // Ignore abort errors
      }
    }
  }
}
