"use client";

import { useCallback, useEffect, useState } from "react";
import { useContinueWatchingStore, useEpisodeProgressStore } from "@/stores";
import { EMBED_SERVER_CATALOG, getEmbedUrl } from "@/lib/embed";
import { RESUME_THRESHOLD_PERCENT } from "@/lib/continue-watching";
import { usePlayerProgressListener } from "@/lib/player-progress";

type WatchProgressInput = {
  tmdbId: number;
  mediaType: "movie" | "tv";
  season?: number;
  episode?: number;
  title: string;
  overview?: string | null;
  vote_average?: number | null;
  poster_path?: string | null;
  backdrop_path?: string | null;
  selectedServerId: string;
  ready: boolean;
};

export function useWatchProgress({
  tmdbId,
  mediaType,
  season,
  episode,
  title,
  overview,
  vote_average,
  poster_path,
  backdrop_path,
  selectedServerId,
  ready,
}: WatchProgressInput) {
  const [urlStartAt, setUrlStartAt] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const parsed = Number(params.get("t") ?? 0);
    setUrlStartAt(Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0);
  }, [tmdbId, season, episode]);

  const { getEntry, recordWatching, recordProgress } = useContinueWatchingStore();

  const savedEntry = getEntry(mediaType, tmdbId);
  const sameEpisode =
    mediaType === "movie" ||
    (savedEntry?.season === season && savedEntry?.episode === episode);

  const savedProgress = sameEpisode ? savedEntry : null;
  const canResume =
    urlStartAt === 0 &&
    savedProgress?.progress_percent != null &&
    savedProgress.progress_percent > RESUME_THRESHOLD_PERCENT &&
    savedProgress.progress_percent < 95;

  const [startAtSec, setStartAtSec] = useState<number | undefined>(
    urlStartAt > 0 ? urlStartAt : undefined
  );
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [userResolvedResume, setUserResolvedResume] = useState(urlStartAt > 0);
  const [hasConfirmedPlayback, setHasConfirmedPlayback] = useState(false);

  // Apply explicit resume offsets after reading the client URL; reset route-local state.
  useEffect(() => {
    const raw = Number(new URLSearchParams(window.location.search).get("t") ?? 0);
    const explicit = Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
    setStartAtSec(explicit || undefined);
    setUserResolvedResume(explicit > 0);
    setShowResumePrompt(false);
  }, [tmdbId, season, episode]);

  // Reset confirmation when server or episode changes
  useEffect(() => {
    setHasConfirmedPlayback(false);
  }, [selectedServerId, tmdbId, season, episode]);

  useEffect(() => {
    setShowResumePrompt(Boolean(canResume && !userResolvedResume));
  }, [canResume, userResolvedResume]);

  useEffect(() => {
    if (!ready || !title) return;
    recordWatching({
      tmdbId,
      media_type: mediaType,
      season,
      episode,
      title,
      overview,
      vote_average,
      poster_path,
      backdrop_path,
    });
  }, [
    ready,
    tmdbId,
    mediaType,
    season,
    episode,
    title,
    overview,
    vote_average,
    poster_path,
    backdrop_path,
    recordWatching,
  ]);

  const handleResume = useCallback(() => {
    setStartAtSec(savedProgress?.current_time_sec ?? undefined);
    setShowResumePrompt(false);
    setUserResolvedResume(true);
  }, [savedProgress?.current_time_sec]);

  const handleStartOver = useCallback(() => {
    setStartAtSec(undefined);
    setShowResumePrompt(false);
    setUserResolvedResume(true);
  }, []);

  const recordEpisodeProgress = useEpisodeProgressStore((state) => state.recordEpisodeProgress);

  const handleProgress = useCallback(
    (progressPercent: number, currentTimeSec: number, durationSec?: number) => {
      setHasConfirmedPlayback(true);
      recordProgress({
        tmdbId,
        media_type: mediaType,
        season,
        episode,
        title,
        overview,
        vote_average,
        poster_path,
        backdrop_path,
        progress_percent: progressPercent,
        current_time_sec: currentTimeSec,
        duration_sec: durationSec,
      });

      if (mediaType === "tv" && season && episode) {
        void recordEpisodeProgress({
          media_type: "tv",
          tmdbId,
          season,
          episode,
          progress_percent: progressPercent,
          current_time_sec: currentTimeSec,
          duration_sec: durationSec,
        });
      }
    },
    [
      tmdbId,
      mediaType,
      season,
      episode,
      title,
      overview,
      vote_average,
      poster_path,
      backdrop_path,
      recordProgress,
      recordEpisodeProgress,
    ]
  );

  const selectedServer =
    EMBED_SERVER_CATALOG.find((s) => s.id === selectedServerId) || EMBED_SERVER_CATALOG[0];
  const embedUrl = ready
    ? getEmbedUrl(selectedServer, mediaType, tmdbId, season, episode, { startAtSec })
    : "";

  // Enable listener immediately for first-time viewers (!canResume) or once resume prompt is resolved
  const listenerEnabled = ready && (!canResume || userResolvedResume) && !showResumePrompt;

  usePlayerProgressListener({
    serverId: selectedServerId,
    domains: selectedServer?.domains ?? [],
    embedUrl,
    enabled: listenerEnabled,
    onProgress: handleProgress,
  });

  return {
    showResumePrompt,
    savedProgress,
    startAtSec,
    hasConfirmedPlayback,
    handleResume,
    handleStartOver,
    handleProgress,
  };
}
