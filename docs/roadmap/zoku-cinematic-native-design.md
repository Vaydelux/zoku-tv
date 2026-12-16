# Zoku Cinematic — frozen implementation specification

Status: Implementation delivered and production build/HTTP qualification passed; scope frozen, browser and device acceptance pending. See AGENTS.md P3 checkpoint for actual evidence.
Baseline: f58b949a7900adbd9584327b04101dc9807c269d; Vercel production READY (phase-2 patch).
Authority: root AGENTS.md. Supersedes visual direction in older roadmap/design documents and docs/design-phase2-remaining.patch (historical evidence); does not supersede security or domain contracts.

## Diagnosis and decisions
- Screenshot: washed-out artwork, floating dock, centered capsule, weak patterns. Actual OS status/call indicators are not app chrome; preserve safe areas.
- Source: app/globals.css .appearance-light .hero-media-scrim has background-color mixes up to 92%; app/cinematic.css and MobileTabBar explicitly describe iOS dock; Navbar renders DynamicIsland; AmbientBackground uses radial orbs; background-patterns default none; layout metadata advertises iOS; design-system.md stale (18 themes, locked entry colors).
- Product name Zoku TV; visual system Zoku Cinematic. Canonical lib/zoku-logo.ts geometry unchanged. No Apple/iOS imitation in user-facing names, copy, controls or decorative chrome. Platform-specific install and safe-area terminology remains valid.
- Keep all 25 existing theme IDs, appearance settings, profile data, pattern IDs and aliases. Retain theme-liquid-glass internal ID and legacy name aliases; rename visible default theme to Zoku Nocturne. Signature proposed signal #EF476F, ember #FF7A18, amber #FFBE0B, ink #10121B, graphite #202431, pearl #F2EFF3. Use existing theme resolver as single source of truth; choose foreground by contrast, not fixed white. No global reset of user theme.
- Light and dark hero share cinematic dark content scrim and white/near-white text within a scoped hero region; surrounding canvas remains themed. No opaque pale global veil; artwork retains saturation. Mobile directional bottom scrim, desktop lateral + bottom scrim, no overlay on actual video. Text contrast >=4.5:1 normal / 3:1 large, nontext interactive contrast >=3:1; strengthen local scrim if needed.
- Flat edge-docked mobile nav with safe-area padding, top border/active signal; no detached pill. Keep 5 destinations and route semantics; desktop inline nav; TV D-pad. Replace visible Dynamic Island with compact Zoku Live status trigger (non-modal popover, retain all actions, store/API/test IDs compatibility); no forced fake system indicators.
- Pattern: static CSS Zoku Ribbon derived from chevrons, Cinema Grid, Signal Trace, Lens Aperture. Reuse existing IDs for existing options, add new ribbon ID; default only when no stored selection, explicit none respected. Scope to background, entry, empty states, quiet panels; never over video or obscure hero artwork. One decorative layer, no competing orbs; performance/reduced-motion fallback. 
- Shape scale: controls 10–12px, cards 16px, panels 20px, sheets 24px; pills only for true badges/toggles when useful. Spacing 4/8/12/16/24/32/48; responsive existing cinematic gutter. Primary CTA bold, secondary outlined/tinted; 44px touch target design target. Avoid nested card chrome.
- Typography: reuse existing installed fonts; Inter body if already available, editorial display hierarchy, no new remote font dependency. CSS-only motion 160–240ms UI, respect reduced motion. No new dependency, WebGL, video backgrounds, subscriptions or hosting costs.

## Ordered workstreams
### P0 Foundation and brand contract (implemented; build READY)
- [ ] Inventory visible iOS/Apple language and CSS selector usage (distinguish legitimate platform guidance).
- [ ] app/globals.css, app/cinematic.css, lib/themes.ts: semantic Zoku surface/action/focus/radius/pattern/hero tokens, migrate shared primitives and legacy selectors incrementally; CSS aliases temporarily if necessary, remove unused after search. Keep default theme resolver and SSR fallback coherent; lib/pwa-brand.ts follows theme.
- [ ] app/layout.tsx metadata, README, ThemeStudioSection, AuthThemePicker and visible labels: Zoku terminology; keep persisted IDs/aliases and test IDs.
- [ ] lib/background-patterns.ts, components/AmbientBackground.tsx, app/globals.css, preauth-theme/profile preferences: single visible pattern layer with correct default vs explicit none, previews and reduced-motion/performance parity.
- Gate: theme switch/persistence and PWA branding continue; no new runtime errors; contrast spot checks on default, warm, green, light/dark. Record commit and actual evidence.

### P1 Navigation and hero (implemented; build READY)
- [ ] Navbar, MobileTabBar, DynamicIsland, design-navigation, cinematic.css: compact app header, anchored mobile bottom nav, desktop inline destinations; preserve search/profile/appearance/live controls. Align top/bottom padding, scroll offsets, hero offset, route-state shell and safe areas. Avoid duplicate nav and overlapping controls at 320px.
- [ ] HeroCarousel, anime/CinematicAnimeHero, anime/AnimeHeroBanner (verify actual use), globals.css, cinematic.css: scoped cinematic foreground and scrims; no pale wash; artwork full contrast outside copy zone, mobile crop and desktop text column; metadata compact labels, CTA + secondary actions, carousel controls; loading/no image fallback.
- [ ] HomeBrowseShell, home/discover/genres: catalog switch, sort and filter rails structured, responsive wrapping/scroll, preserve selection, drag and accessibility.
- Gate: 320/390/768/1024/1440/1920 widths, short landscape, home and anime, no horizontal overflow, clipped controls, nav overlap, or artwork wash; inspect actual screenshots where browser available.

### P2 Cross-route consistency (implemented; build READY)
- [ ] TitleCard/TitleRail, anime/AnimeCard/rails, Continue Watching, Search, Discover, Watchlist: consistent surface, spacing, empty/error/skeleton and interaction states.
- [ ] Title/anime details, watch routes, TheaterPlayerShell, CinematicVideoPlayer, resume/auto-next, RouteStateShell, WatchRouteState: presentation only, preserve fail-closed content gates and playback controls, full screen, keyboard and TV.
- [ ] BrandShell, login/signup/profiles, AuthGate, settings, Theme Studio, QuickInspectorDrawer, CommandPalette, FloatingMenu, Primitives, Toast, loading, 404/error, footer: consistent Zoku material and focus, no regression to startup fixes or modal scroll/focus.
- Gate: all route families coherent; all existing actions accessible; no white wash or iOS mimicry; no duplicate surfaces; account/profile/library unaffected.

### P3 Qualification and finalization (production qualified; browser/device acceptance open)
- [ ] Review actual diff, no unrelated domain changes; run npm run typecheck, npm test, npm run build locally where authorized environment supports Node >=24.12 <25; otherwise use Vercel build and state unrun checks. No GitHub Actions.
- [ ] Browser smoke (existing scripts/rc-browser-smoke.mjs if available) plus actual touch/keyboard/TV and PWA checks; report device gaps honestly. Verify auth startup, profile selection, route navigation, theme persistence, explicit none, overlays, permitted playback and restricted states. Check contrast and reduced motion; no secrets or personal profile screenshots in repo.
- [x] Verify production READY and alias zoku-tv.vercel.app points to intended main SHA; check root, login, manifest/icon/service worker HTTP responses. Do not confuse HTTP 200 with browser acceptance.
- [x] Update AGENTS.md progress, acceptance results and known limitations; update docs/design-system.md and README; retain historical roadmap/patch. Freeze scope and stop feature expansion. Keep AGENTS.md as durable handoff after completion.
- Rollback: revert defective scoped commit on main (no force push), preserve prior known READY deployment; only promote verified build. No security policy rollback.

## Explicit non-goals
No API/provider changes, new scraping or streaming sources, auth redesign, database migration, billing, new features, theme removal, native app rewrite or new graphics dependency. Preserve TMDB/AniList, Firebase, content policy, Kids Mode, player/provider contracts, progress, route URLs, PWA install and cache isolation, startup recovery. Do not weaken iframe sandbox or eligibility checks.

## Delivery evidence
P0/P1/P2 source batches are committed and their Vercel deployments passed. Original checklist is retained as design acceptance reference; unchecked items indicate remaining unverified or not individually audited conditions, not a request for another redesign. See AGENTS.md for exact qualified application SHA and verification scope. No browser/device acceptance is implied.
