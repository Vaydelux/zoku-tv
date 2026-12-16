"use client";

import { useEffect } from "react";
import { captureProfileScope } from "@/stores/profile-scope";

export type PlayerProgressEvent = {
  currentTimeSec: number;
  durationSec?: number;
  progressPercent: number;
};

const PROGRESS_SERVERS = new Set([
  "peachify",
  "vidlink",
  "vixsrc",
  "cinesrc",
]);

const START_AT_SERVERS = new Set(["vidfast", "peachify", "primesrc", "zoryvax"]);

export function isProgressCapableServer(serverId: string): boolean {
  return PROGRESS_SERVERS.has(serverId);
}

export function supportsStartAt(serverId: string): boolean {
  return START_AT_SERVERS.has(serverId);
}

export function isTrustedPlayerOrigin(
  origin: string,
  allowedDomains: string[],
  embedUrl?: string
): boolean {
  if (!origin || origin === "null") return false;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return false;
    const host = parsed.hostname;
    const embedHost = embedUrl ? new URL(embedUrl).hostname : null;
    return (
      allowedDomains.some((domain) => host === domain || host.endsWith(`.${domain}`)) ||
      host === embedHost
    );
  } catch {
    return false;
  }
}

function finitePlayerNumber(value: unknown): number | null {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

export function parsePlayerMessage(data: unknown, serverId: string): PlayerProgressEvent | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const msg = data as Record<string, unknown>;
  let payload = msg;
  if (msg.type === "PLAYER_EVENT" || msg.event === "PLAYER_EVENT" ||
      msg.type === "MEDIA_DATA" || msg.event === "MEDIA_DATA") {
    const nested = msg.data ?? msg.payload ?? msg;
    if (!nested || typeof nested !== "object" || Array.isArray(nested)) return null;
    payload = nested as Record<string, unknown>;
  } else if (!(serverId === "cinesrc" && msg.type === "cinesrc:timeupdate") &&
             typeof msg.currentTime !== "number" && typeof msg.time !== "number") {
    return null;
  }
  const current = finitePlayerNumber(payload.currentTime ?? payload.time ?? payload.position);
  const duration = finitePlayerNumber(payload.duration ?? payload.totalDuration);
  // An unknown duration cannot establish a percentage; do not overwrite known progress with zero.
  if (current === null || duration === null || current < 0 || duration <= 0 || current > duration + 2) return null;
  const bounded = Math.min(current, duration);
  return { currentTimeSec: bounded, durationSec: duration, progressPercent: bounded / duration * 100 };
}

type UsePlayerProgressListenerOptions = {
  serverId: string;
  domains: string[];
  embedUrl?: string;
  enabled?: boolean;
  onProgress: (progressPercent: number, currentTimeSec: number, durationSec?: number) => void;
};

export function usePlayerProgressListener({
  serverId,
  domains,
  embedUrl,
  enabled = true,
  onProgress,
}: UsePlayerProgressListenerOptions) {
  useEffect(() => {
    if (!enabled || !isProgressCapableServer(serverId)) return;

    const isCurrent = captureProfileScope();
    const handleMessage = (event: MessageEvent) => {
      if (!isCurrent()) return;
      const frame = document.querySelector<HTMLIFrameElement>('[data-testid="external-player-frame-wrapper"] iframe');
      if (!frame?.contentWindow || event.source !== frame.contentWindow) return;
      if (!isTrustedPlayerOrigin(event.origin, domains, frame.src || embedUrl)) return;
      const parsed = parsePlayerMessage(event.data, serverId);
      if (!parsed || parsed.currentTimeSec <= 0) return;
      onProgress(parsed.progressPercent, parsed.currentTimeSec, parsed.durationSec);
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [serverId, domains, embedUrl, enabled, onProgress]);
}
