"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Mic, MicOff, Sparkles, X, AlertCircle, ArrowRight, RotateCcw } from "lucide-react";

interface VoiceSearchButtonProps {
  onTranscript?: (text: string) => void;
  className?: string;
  size?: "sm" | "md" | "lg";
}

interface DropdownPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

const SAMPLE_PROMPTS = [
  "Dune: Part Two",
  "Cyberpunk: Edgerunners",
  "Arcane",
  "Interstellar",
  "Attack on Titan",
  "Demon Slayer",
  "Spider-Man",
];

export function VoiceSearchButton({
  onTranscript,
  className = "",
  size = "md",
}: VoiceSearchButtonProps) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);
  const [position, setPosition] = useState<DropdownPosition>({
    top: 70,
    left: 16,
    width: 288,
    maxHeight: 360,
  });

  // Client-only check for hydration safety
  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const SpeechRec =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRec) {
        setIsSupported(false);
      }
    }
  }, []);

  // Calculate dropdown positioning relative to trigger button
  const updatePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;
    const rect = triggerRef.current.getBoundingClientRect();
    const visual = window.visualViewport;
    const vw = visual?.width ?? window.innerWidth;
    const vh = visual?.height ?? window.innerHeight;
    const x = visual?.offsetLeft ?? 0;
    const y = visual?.offsetTop ?? 0;
    const edge = Math.min(16, Math.floor(Math.min(vw, vh) / 2));
    const width = Math.min(380, Math.max(0, vw - edge * 2));
    const maxHeight = Math.max(0, vh - edge * 2);
    const top = Math.max(edge, Math.min(rect.bottom - y + 10, vh - edge - Math.min(maxHeight, 440)));
    setPosition({ top: y + top, left: x + Math.max(edge, Math.min(vw - edge - width, rect.right - x - width)), width, maxHeight: Math.max(0, vh - edge - top) });
  }, []);

  // Update position on open and on window resize/scroll
  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleResize = () => updatePosition();
    const handleScroll = () => updatePosition();

    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.visualViewport?.addEventListener("resize", handleResize);
    window.visualViewport?.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll);
      window.visualViewport?.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("scroll", handleScroll);
    };
  }, [isOpen, updatePosition]);

  // Handle click outside & Escape key
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        triggerRef.current &&
        triggerRef.current.contains(target)
      ) {
        return;
      }
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        stopListening();
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        stopListening();
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => () => {
    const active = recognitionRef.current;
    recognitionRef.current = null;
    if (active) {
      active.onstart = active.onresult = active.onerror = active.onend = null;
      try { active.abort(); } catch { /* already stopped */ }
    }
  }, []);

  const startListening = () => {
    setErrorMessage(null);
    setTranscript("");

    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRec) {
      setIsSupported(false);
      setErrorMessage(
        "Voice input is not supported in this browser. You can type your query in the search bar."
      );
      return;
    }

    try {
      const previous = recognitionRef.current;
      recognitionRef.current = null;
      if (previous) {
        previous.onstart = previous.onresult = previous.onerror = previous.onend = null;
        try { previous.abort(); } catch { /* already stopped */ }
      }

      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        if (recognitionRef.current !== recognition) return;
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        if (recognitionRef.current !== recognition) return;
        let currentTranscript = "";
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
      };

      recognition.onerror = (event: any) => {
        if (recognitionRef.current !== recognition) return;
        console.warn("Speech recognition error:", event.error);
        if (event.error === "not-allowed") {
          setErrorMessage("Microphone permission was denied. Please allow microphone access.");
        } else if (event.error === "no-speech") {
          setErrorMessage("No voice detected. Tap 'Listen Again' and speak clearly.");
        } else {
          setErrorMessage(`Voice recognition failed (${event.error}). Please try again.`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
        recognitionRef.current = null;
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      setErrorMessage("Could not activate microphone. Please try again.");
      setIsListening(false);
    }
  };

  const stopListening = () => {
    const active = recognitionRef.current;
    recognitionRef.current = null;
    if (active) {
      active.onstart = active.onresult = active.onerror = active.onend = null;
      try { active.abort(); } catch { /* already stopped */ }
    }
    setIsListening(false);
  };

  const handleToggle = () => {
    if (isOpen) {
      stopListening();
      setIsOpen(false);
    } else {
      setIsOpen(true);
      setTranscript("");
      setErrorMessage(null);
      // Start from the explicit user gesture; no delayed microphone activation.
      startListening();
    }
  };

  const applyTranscript = (textToApply: string) => {
    const trimmed = textToApply.trim();
    if (!trimmed) return;
    stopListening();
    setIsOpen(false);

    if (onTranscript) {
      onTranscript(trimmed);
    } else {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const sizeClasses = {
    sm: "p-1.5 h-7 w-7 text-xs",
    md: "p-2 h-8 w-8 text-sm",
    lg: "p-2.5 h-10 w-10 text-base",
  }[size];

  return (
    <>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-label={isOpen && isListening ? "Stop voice search" : "Open voice search"}
        title={isOpen ? "Close voice search" : "Search by voice"}
        data-testid="voice-search-trigger"
        className={`relative inline-flex items-center justify-center rounded-xl transition-all duration-300 ${sizeClasses} ${
          isOpen
            ? "bg-primary text-primary-contrast shadow-md shadow-primary/30 scale-105"
            : "text-on-surface-variant hover:text-primary hover:bg-surface/80 active:scale-95"
        } ${className}`}
      >
        {isListening ? (
          <Mic className="h-4 w-4 animate-pulse text-white" />
        ) : (
          <Mic className="h-4 w-4" />
        )}

        {isListening && (
          <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
          </span>
        )}
      </button>

      {/* Unconstrained Portal Dropdown */}
      {mounted &&
        isOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] pointer-events-none">
            {/* Backdrop for click outside on mobile / focus trap */}
            <div
              className="absolute inset-0 bg-black/40 backdrop-blur-[2px] pointer-events-auto transition-opacity duration-300 sm:bg-black/20"
              onClick={() => {
                stopListening();
                setIsOpen(false);
              }}
            />

            {/* Dropdown Container */}
            <div
              ref={dropdownRef}
              data-testid="voice-search-dropdown"
              role="dialog"
              aria-label="Voice search"
              style={{ top: position.top, left: position.left, width: position.width, maxHeight: position.maxHeight }}
              className="pointer-events-auto absolute z-[101] overflow-y-auto overscroll-contain rounded-2xl border border-border-custom bg-surface/95 p-5 text-on-surface shadow-2xl backdrop-blur-2xl transition-all duration-200 animate-scale-up"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border-custom pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/20 text-primary">
                    <Mic className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold tracking-wide text-on-surface">
                      Voice Search
                    </h3>
                    <p className="text-[10px] font-mono text-on-surface-variant">
                      {isListening ? "Listening now..." : "Audio input ready"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    stopListening();
                    setIsOpen(false);
                  }}
                  className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-hover hover:text-on-surface transition-colors"
                  aria-label="Close voice search"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Main Listening Center */}
              <div className="flex flex-col items-center justify-center py-4 text-center">
                {/* Glowing Mic Orb */}
                <div className="relative flex items-center justify-center my-2">
                  {isListening && (
                    <>
                      <span className="absolute h-20 w-20 rounded-full bg-primary/20 animate-ping" />
                      <span className="absolute h-16 w-16 rounded-full bg-primary/30 animate-pulse" />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={isListening ? stopListening : startListening}
                    className={`relative flex h-14 w-14 items-center justify-center rounded-2xl shadow-xl transition-all duration-300 active:scale-95 ${
                      isListening
                        ? "bg-primary text-primary-contrast shadow-primary/40 scale-105"
                        : "bg-background/70 hover:bg-surface-hover border border-border-custom text-on-surface"
                    }`}
                  >
                    {isListening ? (
                      <Mic className="h-7 w-7 animate-pulse text-primary-contrast" />
                    ) : (
                      <MicOff className="h-6 w-6 text-on-surface-variant" />
                    )}
                  </button>
                </div>

                {/* Animated frequency equalizer bars */}
                {isListening ? (
                  <div className="flex items-center gap-1 mt-3 h-5">
                    {[30, 70, 100, 50, 85, 40, 95, 60, 45].map((height, idx) => (
                      <span
                        key={idx}
                        className="w-1 bg-gradient-to-t from-primary to-accent rounded-full animate-pulse"
                        style={{
                          height: `${height}%`,
                          animationDelay: `${idx * 110}ms`,
                          animationDuration: "800ms",
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-on-surface-variant mt-2">
                    Tap the mic to start listening
                  </p>
                )}

                {/* Live Transcript Display */}
                <div className="mt-3 w-full">
                  {transcript ? (
                    <div className="space-y-2">
                      <div className="rounded-xl bg-primary/10 border border-primary/25 px-3 py-2.5">
                        <p className="text-xs font-semibold text-primary break-words">
                          “{transcript}”
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyTranscript(transcript)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary hover:opacity-90 py-2.5 px-4 text-xs font-bold text-primary-contrast uppercase tracking-wider transition-all shadow-lg shadow-primary/25 active:scale-95"
                      >
                        <span>Search For “{transcript}”</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-xs text-on-surface font-medium">
                        {isListening
                          ? "Say a movie, TV show, anime, or genre..."
                          : "Speak clearly into your microphone"}
                      </p>
                      {errorMessage && (
                        <div className="flex items-center justify-center gap-1.5 text-[11px] text-amber-500 pt-1">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{errorMessage}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Retry action button when not listening */}
                {!isListening && (
                  <button
                    type="button"
                    onClick={startListening}
                    className="mt-3 flex items-center gap-1.5 rounded-xl border border-border-custom bg-background/60 px-4 py-2 text-xs font-semibold text-on-surface hover:bg-surface-hover transition-all active:scale-95"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Listen Again</span>
                  </button>
                )}
              </div>

              {/* Quick Suggestion Chips */}
              <div className="border-t border-border-custom pt-3 text-left">
                <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant flex items-center gap-1 mb-2">
                  <Sparkles className="h-3 w-3 text-primary" />
                  <span>Popular Voice Queries:</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => applyTranscript(prompt)}
                      className="px-2.5 py-1 rounded-lg border border-border-custom bg-background/60 hover:border-primary/50 hover:bg-primary/10 hover:text-primary text-[11px] font-medium text-on-surface-variant transition-all active:scale-95 whitespace-nowrap"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
