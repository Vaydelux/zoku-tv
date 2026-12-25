import test from "node:test";
import assert from "node:assert/strict";
import { BRAND_HUBS } from "./brand-hubs";
import {
  BRAND_LOGO_SPECS,
  getAllBrandLogoSlugs,
  getBrandLogoCssVars,
  getBrandLogoSizeClass,
  getBrandLogoSpec,
} from "./brand-hub-logos";

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

test("every configured brand hub has a complete adaptive SVG logo specification", () => {
  const slugs = getAllBrandLogoSlugs();
  assert.equal(slugs.length, 7);
  assert.deepEqual(slugs, BRAND_HUBS.map((h) => h.slug));

  for (const hub of BRAND_HUBS) {
    const spec = getBrandLogoSpec(hub.slug);
    assert.ok(spec, `Missing logo spec for ${hub.slug}`);
    assert.equal(spec.slug, hub.slug);
    assert.ok(spec.ariaLabel.trim().length > 0);
    assert.match(spec.viewBox, /^0 0 \d+ \d+$/);
    assert.match(spec.accentDark, HEX_COLOR_RE);
    assert.match(spec.accentSecondaryDark, HEX_COLOR_RE);
    assert.match(spec.accentLight, HEX_COLOR_RE);
    assert.match(spec.accentSecondaryLight, HEX_COLOR_RE);
    assert.ok(spec.glowDark.startsWith("rgba("));
    assert.ok(spec.glowLight.startsWith("rgba("));
  }

  assert.equal(Object.keys(BRAND_LOGO_SPECS).length, BRAND_HUBS.length);
  assert.equal(getBrandLogoSpec("disney").ariaLabel, "Disney+");
});

test("brand logo CSS custom properties expose both dark and light theme accents", () => {
  const vars = getBrandLogoCssVars("star-wars") as Record<string, string>;
  assert.equal(vars["--hub-accent-dark"], "#FACC15");
  assert.equal(vars["--hub-accent-light"], "#B45309");
  assert.notEqual(vars["--hub-accent-dark"], vars["--hub-accent-light"]);
  assert.ok(vars["--hub-glow-dark"]);
  assert.ok(vars["--hub-glow-light"]);
});

test("brand logo size helper maps sm, md, and lg to distinct responsive height classes", () => {
  const sm = getBrandLogoSizeClass("sm");
  const md = getBrandLogoSizeClass("md");
  const lg = getBrandLogoSizeClass("lg");

  assert.notEqual(sm, md);
  assert.notEqual(md, lg);
  assert.ok(sm.includes("h-7"));
  assert.ok(md.includes("h-9"));
  assert.ok(lg.includes("h-12"));
});
