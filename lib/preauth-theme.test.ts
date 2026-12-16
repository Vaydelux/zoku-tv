import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BACKGROUND_PATTERN_OPTIONS,
  DEFAULT_PATTERN_ID,
  normalizePatternId,
  getPatternOption,
  getPatternPalette,
  getPatternPreviewStyle,
} from "./background-patterns";
import {
  DEFAULT_STORED_THEME_PREFERENCE,
  readPreAuthThemePreference,
  writePreAuthThemePreference,
  readPendingLoginThemeHandoff,
  consumePendingLoginThemeHandoff,
  readProfilePatternPreference,
  writeProfilePatternPreference,
  type StorageLike,
} from "./preauth-theme";
import { DEFAULT_THEME_ID, THEME_OPTIONS } from "./themes";

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe("background patterns & pre-auth theme persistence", () => {
  it("provides six curated backdrop options with safe fallback normalization", () => {
    assert.equal(BACKGROUND_PATTERN_OPTIONS.length, 6);
    const ids = new Set(BACKGROUND_PATTERN_OPTIONS.map((p) => p.id));
    assert.equal(ids.size, 6);
    assert.equal(normalizePatternId("architect-grid"), "architect-grid");
    assert.equal(DEFAULT_PATTERN_ID, "none");
    assert.equal(normalizePatternId("none"), "none");
    assert.equal(normalizePatternId("unknown-pattern"), DEFAULT_PATTERN_ID);
    assert.equal(getPatternOption("dot-matrix").name, "Pure Canvas");
  });

  it("preserves explicit Pure Canvas selections", () => {
    const localStore = createMemoryStorage();
    writePreAuthThemePreference({ patternId: "none" }, { localStore });
    assert.equal(readPreAuthThemePreference(localStore).patternId, "none");
    writeProfilePatternPreference("p", "none", localStore);
    assert.equal(readProfilePatternPreference("p", localStore), "none");
  });

  it("reads default preference when storage is empty or corrupted", () => {
    const localStore = createMemoryStorage();
    assert.deepEqual(
      readPreAuthThemePreference(localStore),
      DEFAULT_STORED_THEME_PREFERENCE
    );

    localStore.setItem("zoku_preauth_theme_v1", "{bad-json");
    assert.deepEqual(
      readPreAuthThemePreference(localStore),
      DEFAULT_STORED_THEME_PREFERENCE
    );
  });

  it("persists login theme selection to localStorage and queues one-time session handoff", () => {
    const localStore = createMemoryStorage();
    const sessionStore = createMemoryStorage();

    const saved = writePreAuthThemePreference(
      {
        themeId: "theme-indigo",
        appearance: "light",
        patternId: "architect-grid",
      },
      {
        markForAuthHandoff: true,
        localStore,
        sessionStore,
      }
    );

    assert.equal(saved.themeId, "theme-indigo");
    assert.equal(saved.appearance, "light");
    assert.equal(saved.patternId, "architect-grid");

    assert.deepEqual(readPreAuthThemePreference(localStore), saved);
    assert.deepEqual(readPendingLoginThemeHandoff(sessionStore), saved);

    const consumed = consumePendingLoginThemeHandoff(sessionStore);
    assert.deepEqual(consumed, saved);
    assert.equal(readPendingLoginThemeHandoff(sessionStore), null);
  });

  it("normalizes invalid theme or pattern values written into storage", () => {
    const localStore = createMemoryStorage();
    localStore.setItem(
      "zoku_preauth_theme_v1",
      JSON.stringify({
        themeId: "not-a-theme",
        appearance: "sepia",
        patternId: "not-a-pattern",
      })
    );

    assert.deepEqual(readPreAuthThemePreference(localStore), {
      themeId: DEFAULT_THEME_ID,
      appearance: "dark",
      patternId: DEFAULT_PATTERN_ID,
    });
  });

  it("stores per-profile pattern preferences and falls back to pre-auth pattern", () => {
    const localStore = createMemoryStorage();
    writePreAuthThemePreference(
      { patternId: "diagonal-weave" },
      { localStore, sessionStore: null }
    );

    assert.equal(readProfilePatternPreference("profile_new", localStore), "diagonal-weave");

    writeProfilePatternPreference("profile_1", "aurora-rings", localStore);
    assert.equal(readProfilePatternPreference("profile_1", localStore), "aurora-rings");
    assert.equal(readProfilePatternPreference("profile_2", localStore), "diagonal-weave");
  });
});


describe("quiet canvas pattern contract", () => {
  it("defaults to an untextured canvas without discarding explicit saved patterns", () => {
    const storage = createMemoryStorage();
    assert.equal(readPreAuthThemePreference(storage).patternId, "none");
    for (const option of BACKGROUND_PATTERN_OPTIONS) {
      writeProfilePatternPreference("p", option.id, storage);
      assert.equal(readProfilePatternPreference("p", storage), option.id);
    }
  });
  it("uses transparent, low-alpha inks instead of opaque color mixtures", () => {
    for (const option of BACKGROUND_PATTERN_OPTIONS.filter(p => p.id !== "none")) {
      const mixes = [...option.previewImage.matchAll(/color-mix\(in srgb, var\(--zoku-pattern-(?:main|accent|blend|neutral)\) (\d+)%, transparent\)/g)];
      assert.ok(mixes.length > 0, option.id);
      assert.equal(mixes.length, option.previewImage.split("color-mix(").length - 1, option.id);
      assert.ok(mixes.every(match => Number(match[1]) <= 22), option.id);
    }
  });
});


describe("theme-aware pattern gallery", () => {
  it("derives four distinct ink roles for each of 25 themes in both appearances", () => {
    assert.equal(THEME_OPTIONS.length,25);
    for (const theme of THEME_OPTIONS) {
      const dark=getPatternPalette(theme.tokens,"dark");
      const light=getPatternPalette(theme.lightTokens,"light");
      assert.equal(Object.keys(dark).length,4);
      assert.equal(Object.keys(light).length,4);
      assert.notDeepEqual(dark,light);
      assert.ok(dark["--zoku-pattern-main"].includes(theme.tokens.primary));
      assert.ok(light["--zoku-pattern-accent"].includes(theme.lightTokens.accent));
      assert.ok(light["--zoku-pattern-main"].includes(theme.lightTokens.onSurface));
      for (const pattern of BACKGROUND_PATTERN_OPTIONS) {
        const preview=getPatternPreviewStyle(pattern,theme.lightTokens,"light");
        assert.equal(preview.backgroundImage,pattern.previewImage);
        assert.equal(preview.backgroundSize,pattern.sampleSize);
        assert.equal(preview.backgroundRepeat,"no-repeat");
        assert.equal(preview.backgroundPosition,pattern.previewPosition);
        assert.equal(preview["--zoku-pattern-main"],light["--zoku-pattern-main"]);
        assert.equal(getPatternPreviewStyle(pattern,theme.tokens,"dark",false).backgroundSize,pattern.previewSize);
      }
    }
  });
  it("keeps five distinct compositions with explicitly nonrepeating layers",()=>{
    const patterns=BACKGROUND_PATTERN_OPTIONS.filter(p=>p.id!=="none");
    assert.equal(new Set(patterns.map(p=>p.previewImage)).size,5);
    assert.ok(patterns.every(p=>!p.previewImage.includes("repeating-linear-gradient")));
    assert.equal(getPatternOption("none").previewImage,"none");
  });
});

  
it("maps retired redundant pattern IDs to stable curated choices", () => {
  assert.equal(normalizePatternId("zoku-ribbon"), "diagonal-weave");
  assert.equal(normalizePatternId("dot-matrix"), "none");
  assert.equal(normalizePatternId("crosshatch"), "architect-grid");
  const store=createMemoryStorage();
  store.setItem("zoku_profile_pattern_v1_existing", "zoku-ribbon");
  assert.equal(readProfilePatternPreference("existing",store), "diagonal-weave");
});
