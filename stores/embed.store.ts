import { create } from "zustand";
import { EMBED_SERVER_CATALOG } from "@/lib/embed";
import { readLocalServerConfig } from "@/lib/dynamic-servers";
import { readSelectedServer, writeSelectedServer } from "@/lib/playback-preferences";
import { captureProfileScope } from "./profile-scope";
import { useSessionStore } from "./session.store";
import { useDynamicServerStore } from "./dynamic-servers.store";
import { useDynamicIslandStore } from "./ui.store";

export interface EmbedState {
  selectedServerId: string;
  iframeMode: "Strict" | "Compatibility";
  serverHealth: Record<string, { status: "good" | "failing"; lastTested: number }>;
  setServerId: (id: string) => void;
  setIframeMode: (mode: "Strict" | "Compatibility") => void;
  markServerFailing: (id: string) => void;
  resetHealth: () => void;
  hydrateEmbedPreferences: () => void;
}

export const useEmbedStore = create<EmbedState>((set, get) => ({
  selectedServerId: "vidsrc",
  iframeMode: "Strict",
  serverHealth: {},

  setServerId: (id) => {
    const customTmdb = useDynamicServerStore.getState().config.customTmdbServers;
    const builtIn = EMBED_SERVER_CATALOG.find((server) => server.id === id);
    const custom = customTmdb.find((server) => server.id === id);
    const nextId = builtIn || custom ? id : "vidsrc";
    set({ selectedServerId: nextId });
    const session = useSessionStore.getState();
    writeSelectedServer(session.user?.uid, session.currentProfile?.id, "tmdb", nextId);
    const label = builtIn?.name || custom?.name || nextId;
    useDynamicIslandStore.getState().pushActivity("Server Switched", {
      detail: label,
      tone: "accent",
    });
  },

  setIframeMode: (mode) => {
    const session = useSessionStore.getState();
    if (!session.user || !session.currentProfile) return;
    const isCurrent = captureProfileScope();
    const previous = get().iframeMode;
    set({ iframeMode: mode });
    void session.updateProfile(session.currentProfile.id, { iframeModePreference: mode })
      .catch((error) => {
        if (isCurrent() && get().iframeMode === mode) set({ iframeMode: previous });
        console.error("Failed to save iframe preference", error);
      });
  },

  markServerFailing: (id) => {
    const health = { ...get().serverHealth };
    health[id] = { status: "failing", lastTested: Date.now() };
    set({ serverHealth: health });
  },

  resetHealth: () => set({ serverHealth: {} }),

  hydrateEmbedPreferences: () => {
    const { user, currentProfile } = useSessionStore.getState();
    const saved = readSelectedServer(user?.uid, currentProfile?.id, "tmdb");
    const cfg = readLocalServerConfig(currentProfile?.id, user?.uid);
    const known = saved && (EMBED_SERVER_CATALOG.some(server => server.id === saved) ||
      cfg.customTmdbServers.some(server => server.id === saved) ||
      useDynamicServerStore.getState().config.customTmdbServers.some(server => server.id === saved));
    set({
      selectedServerId: known && saved ? saved : "vidsrc",
      iframeMode: currentProfile?.iframeModePreference === "Compatibility" ? "Compatibility" : "Strict",
      serverHealth: {},
    });
  },
}));
