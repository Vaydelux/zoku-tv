# AGENTS.md — Zoku TV engineering handoff

## Current mission
Maintain the delivered **Zoku Cinematic** native branding refactor. Implementation scope is frozen; only verified regressions or outstanding acceptance findings may reopen it. Read [frozen plan](docs/roadmap/zoku-cinematic-native-design.md) before editing. This is the active design authority; older roadmap/design docs are historical where inconsistent.

## Execution rules
- main only; incremental coherent commits, no force push; use expected-head protection. No GitHub Actions (use [skip ci] on commits). Vercel main deployment only; no new paid infrastructure or dependencies.
- Resume at first unresolved acceptance item; batch related work, avoid speculative features and unnecessary tests/docs. Review source before edits. Preserve canonical SVG, 25 themes and saved IDs, auth/profile isolation, content eligibility, Kids Mode, PWA, existing providers and playback. Do not widen trust boundaries.
- Update this file at each integration checkpoint in same commit where practical: completed items, remaining items, exact commit/ref, evidence, blockers, next action. Never mark work done based solely on intention; never claim device or browser verification from HTTP/build alone.
- Keep durable plan and this handoff through finalization; mark completed and freeze when release gates are met. Do not delete documentation until user requests it.

## Baseline / recovery
- Source baseline f58b949a7900adbd9584327b04101dc9807c269d, prior redesign patch applied 29 hunks / 9 files.
- Verified Vercel production READY, alias zoku-tv.vercel.app, deployment dpl_25BiBgVzRYJrcqPCtWpjp42JnNtA.
- Existing auth boot recovery, theme-aware PWA icons and route-state nav must remain. Real authenticated browser/device acceptance remains unverified.
- Root AGENTS.md did not exist in inspected baseline; this file establishes the handoff.
- Rollback via scoped revert, not destructive branch reset; retain last verified production build.

## Progress ledger
| Priority | Batch | Status | Evidence / next action |
|---|---|---|---|
| P0 | Source audit and frozen design specification | Complete | baseline files inspected; plan committed with this handoff |
| P0 | Tokens, pattern defaults, naming and metadata | Implemented; build READY | Zoku Nocturne, shared canvas, 9 patterns, legacy aliases, source tests updated. Browser checks pending. |
| P1 | Header/mobile navigation/Zoku Live | Implemented; build READY | edge-anchored nav, live trigger, structured header; route and control contracts preserved |
| P1 | Movie/anime hero and browse controls | Implemented; build READY | dark scoped artwork scrim, shared CTA, structured catalog and filter controls |
| P2 | Cross-route UI consistency | Implemented; build READY | shared card/dialog/control radii, entry/settings/library/detail/error surfaces, Zoku copy, documentation; browser review pending |
| P3 | Build, browser smoke, Vercel production and freeze | Release deployed; acceptance pending | production READY, 9/9 HTTP probes, 25/25 primary CTA contrast calculations; browser/device acceptance not run, scope frozen pending defects |

## Completion gates
Functional integrated app, installable PWA, production build ready, critical user journeys and responsive presentation verified to extent environment permits. Record manual/device gaps separately; do not falsely certify enterprise readiness or browser acceptance. No exhaustive environment-only validation gate. Final response includes built changes, production link, exact commit, actual verification, missing items, and freeze decision.

## Resume procedure
1. Read this file and frozen plan; check main SHA, current deployment, working diff.
2. Execute only unresolved acceptance checks or confirmed regression fixes; no new feature scope.
3. Check relevant build/critical behavior; commit source plus updated ledger; inspect Vercel status at meaningful checkpoints.
4. Continue through P3; update design-system/README and freeze. 

### P0 checkpoint
- Parent 1602ab1; this source batch changes theme and material foundation, root canvas, pattern defaults, metadata and theme studio. Existing stored `none` and all original theme/pattern IDs remain valid. Default palette changes by approved direction; existing default-ID users receive Zoku Nocturne. Tests updated but not run locally. Remaining UI naming and component styles proceed in P1/P2. Do not claim visual acceptance before browser evidence.

### P1 checkpoint
- Parent e8c58e3; source batch applies structured header, anchored mobile nav, Zoku Live and both active hero components, dark local contrast zone, browse control styling. Internal component names/test IDs remain compatible. No browser evidence yet; build pending. Next P2 cross-route consistency and P3 qualification.

### P2 checkpoint
- Parent 6ff0ba08f91a1ab8e4473c04860d07d6ae9f64d4; P0 and P1 deployments READY (dpl_78EoBdXynpGk1wg2CpS2qgJmoipL and dpl_2tsaUrhNL5tXXXZDMEmpLgJTupH8). P2 normalizes shared card, panel and action geometry, reduces unnecessary action-strip blur, updates user-facing Zoku copy across auth, settings, footer, search/discover/library and detail surfaces, and refreshes design-system/README. Internal legacy CSS classes remain compatibility selectors. No domain logic or provider changes. P2 Vercel build and actual browser/device acceptance pending. Next: P3 release qualification; address actual regressions only.

### P3 checkpoint — 2026-12-17 (Asia/Manila)
- Qualified application source: 8edff1f48ff4f074815235a4ceb87ca0c907a006. Vercel deployment dpl_8TvTzRW7knmLyFCtZGgnoLh8cs64 READY, production alias zoku-tv.vercel.app; compilation and Next.js type-check completed, 13/13 static pages generated, production build 42s. P2 diff reviewed: 31 files, presentation and documentation only.
- Production HTTP checks 9/9 passed: root/login/signup (Zoku Live metadata, zoku-ribbon default and JS/manifest references), default and Matcha-light standalone manifests, default SVG icon (signal #EF476F to #FFAE45), light maskable PNG, ICO, service worker (v8 and isolation logic present). No HTTP check is a substitute for hydration, install or authentication evidence.
- Computed WCAG contrast for solid primary and the actual button-gradient endpoint across 25 source palette seeds (same primary for dark/light): minimum 4.70:1 solid and 5.76:1 endpoint; default 5.80/6.62, Sunset 7.49/8.39, Matcha 9.22/10.07. All pass 4.5:1 for those specific pairs only; not a whole-app accessibility certification.
- GitHub push workflow runs for qualified application SHA: zero. No paid compute or new dependencies added. Local execution blocked by Node 22.16 (project requires >=24.12 <25) and unavailable external DNS/network. Existing browser smoke script deliberately refuses remote production URLs; do not bypass it or fabricate authenticated results. No standalone npm test, real browser rendering, PWA install, authenticated profile flow, actual playback, touch/TV D-pad or visual acceptance claimed.
- Decision: freeze implemented visual scope, keep production live and preserve this durable handoff. Next action is a focused device/browser acceptance pass (320/390/768/1024/1440/1920 widths plus landscape, both catalogs, light/dark, pattern none persistence, auth/profile, watch, restricted content and PWA install). Fix only reproducible defects. Documentation-only follow-up does not change application source. Older iOS-oriented roadmaps and original patch are historical references, not active instructions.

### User visual acceptance regression — 2026-12-17
- User screenshots show dark hero title/synopsis in light appearance; root @theme aliases resolved outside the local hero scope. Fix: inline Tailwind theme references plus explicit local title, synopsis and secondary-action foreground, stronger local text scrim. No artwork whitening.
- Pattern audit: thin ribbon strokes multiplied by low layer opacity, plus static ambient layer hidden in 60fps/TV mode. Fix: repeated 48px geometric motif, stronger pattern contrast/opacity, mobile-specific intensity, keep static pattern on performance surfaces while disabling decorative canvas gradient. Explicit none remains respected.
- User requested Nocturne canvas across most themes: 23/25 dark palettes now share ink/graphite neutral bases; Crimson Cinema and Platinum Frost retain specialized canvases. All 25 retain existing IDs and primary/accent colors and shared light pearl canvas. Updated theme contract test. Actual mobile/desktop reacceptance pending; no browser verification claim. Parent bb9013a43073986fcad07f9c00a75a2da131b58f.

### Mobile acceptance correction — 2026-12-17
- Parent 7dfafe0c359c5c075266d97c1bc5388734b8088b. User Android screenshots establish footer overlapping bottom navigation and clipped search placeholders. Source audit: route transition z-index trapped Navbar's fixed tab bar under sibling footer z-10; search input reserved 10.5rem for absolute controls even when empty; page min-height plus footer and padding caused unnecessary vertical space. 
- Fix: SiteChrome owns one fixed edge navigation outside keyed route transition, with shared clearance and no footer elevation; normal-flow compact footer; flexible search field and concise placeholders; watchlist field min-width and readable mobile font; hide dock on exact watch and nested auth routes. Preserve all destinations, voice, autocomplete, history and profile functionality. No floating iOS dock restoration. 
- Source audit includes Home, Discover, Genres, Search, Watchlist, Settings, title/anime and watch route shells. Source changes require Vercel qualification and actual mobile/desktop acceptance (not yet verified). Next: verify footer expanded and collapsed at scroll end, tab bar tap targets, 320/390px search empty/filled/voice/clear and landscape; then freeze. No GitHub Actions.

### Hardening checkpoint — 2026-12-17
- Parent a8852c24613671f3fcf74f211dfaac97415d7139, previous mobile correction production READY. Hardened measured mobile nav clearance with ResizeObserver/fallback CSS; narrow search wraps controls rather than squeezing text; shared floating placement accounts for real visual viewport and drops artificial minimum height. Added geometry regression cases. Session: bind user before publishing cache, clear previous active profile on account change, ignore stale callbacks and cancel timers; profile read failure surfaces retry instead of falsely declaring an empty library; local initial listener cancels and reports errors. SW registration bypasses stale script cache. No policy/provider/schema changes. Build and browser acceptance pending; no GitHub Actions.

- Follow-up hardening: voice search no longer schedules delayed microphone activation, detaches stale recognition callbacks and aborts on close/unmount; popover is constrained to the visual viewport. Autocomplete clears stale suggestions, skips closed queries and scopes keyboard interception to its input. SW v9 bounds public icon cache (96 entries) and rejects redirects/non-image responses; cookie-dependent icon requests remain private. No domain expansion. Final build and actual device acceptance remain required.

### Hardening release qualification — 2026-12-17 (Asia/Manila)
- Qualified application SHA 38768dfb780118f8cca944d19ccc9a1736260d9f, Vercel dpl_7ybG2YTwa3DF9FemhuPqbJmRE4fA READY and production alias zoku-tv.vercel.app. Previous hardening batch 15959f7 also READY. Build evidence: Deployment completed; Build Completed in /vercel/output [41s];  ✓ Generating static pages (13/13);    Generating static pages (9/13) ;  ✓ Compiled successfully in 10.1s. Both application commits have zero push workflow runs.
- 13/13 targeted existing navigation and floating-position regression cases passed using fetched source with TypeScript-only annotations removed and an isolated JavaScript assertion harness; not the full npm suite. 11/11 service-worker source checks passed in a mocked CacheStorage/fetch environment, including private/redirect/HTML exclusion, bypass of APIs/RSC/build chunks, offline navigation 503, and 96-entry public icon bound. Neither harness constitutes browser testing.
- 9/9 production HTTP probes passed: root, login, signup, SW v9, ICO, standalone Matcha-light manifest, dark SVG, light PNG, and empty-theme icon with private/no-store. Vercel production error/fatal log query for preceding 30 minutes returned no matching records; client exceptions and actual authentication/playback are not established by this result.
- Local project checkout/build remains blocked by external DNS and Node 22 vs required Node 24. Actual browser/mobile visual, microphone permission, account switching, playback, PWA installation and TV focus acceptance remain open. Maintain scope freeze; only fix reproducible defects, not speculative features. No further source changes in this qualification checkpoint. Next action: device acceptance of the reported footer/search regression and authenticated critical journeys.

### Functional isolation hardening — 2026-12-17
- Parent c74601cf1922dc24bbe0d593a7082dd78190056a. Source review found previous-profile in-memory merge, delayed playback writes resolving against the new active profile, late history reads/rollback callbacks and cross-profile listener races. Added profile scope epoch and synchronous in-memory resets on identity transition, listener guards, deferred recording guards, search history revision checks, and guarded post-await profile mutations. Scoped cache purge to Zoku names. No schema or existing local storage key migration, no new features. Legacy local caches still use generated profile IDs; full device/account-switch verification remains open. Vercel build pending; no GitHub Actions.

- Follow-up review: preserve continue-watching-to-history merge semantics, abort multi-stage library import when scope changes (partial original-profile writes explicitly reported), merge latest local playback records rather than initial captured snapshot, and close profile-specific overlays/activity on identity changes. No full browser acceptance claimed.

### Persistence and overlay hardening — 2026-12-17
- Parent b8972cbef2a4a26944fa52caa6ecaebe18ad43d1; prior isolation deployment dpl_2Pwre9zXwoVvyuaUFnDeh7Q4zCZU READY. Found global custom-server fallback and write-through leaking settings between profiles; remove fallback and write-through without deleting existing profile-specific values or legacy global key. No-profile reads use built-in defaults. Profile deletion clears exact known local keys; no broad migration of legacy profile-ID-only cache keys (requires ownership provenance). Quick trailer uses request generation and clears payload on close; inspector clears target. Optimistic failure rollback only if no newer state replaced the optimistic snapshot. Local document/ordered collection delivery cancels on unsubscribe and handles corrupt reads. Source changes require Vercel qualification. No GitHub Actions.

### Playback preference and startup hardening — 2026-12-17
- Parent 37d351e758af32593161c2a8deb65f0f43a46500, previous deployment dpl_DrnVd1soeZW48usXNwyGQCBacnyv READY. Found global selected server and iframe mode persistence; selected movie/TV and anime server keys now include account, profile and catalog, with no inheritance of legacy global choices. Iframe mode uses cloud profile preference with Strict fallback; server health resets on identity changes. Anime retains its existing sandbox default and per-route toggle; no provider or sandbox-policy expansion. Optional listener failures no longer prevent remaining listeners from initializing or cleaning up. Adult preference GET results cannot override a newer explicit choice (generation guard; browser preference, not parental enforcement). Added targeted tests; no full browser suite claimed. Existing local library cache keys remain legacy profile-ID-only; no destructive migration. No GitHub Actions.

### Atomic backup and API cache hardening — 2026-12-17
- Parent c9157b2a7783d3e7a121417eeb73ac5568b83148, production READY. Library replace requires all three array sections, rejects invalid entries and unsupported versions, bounds input size. Import now uses one bounded Firestore batch (max 400 writes, server-backed enumeration for replace), or a single local-demo storage write. No optimistic destructive updates before commit; account/profile captured and checked before commit, no post-commit publication to another profile. Import UI blocks duplicate submissions and surfaces errors. Existing legacy profile-ID cache keys unchanged: no unsafe ownership inference. Replace is for the three backup collections, not episode/resume data; not a serializable multi-device transaction. Server API cache bounds in-flight distinct keys and ignores stale completions after clear. Added cache regression test. No GitHub Actions; build and browser acceptance pending.

- Follow-up acceptance: 8/8 mocked atomic import checks passed (all backup sections replaced, sibling retained, one local write, quota failure unchanged, expired scope blocked, cloud rejection propagated, undefined omitted, oversized batch rejected); 3/3 isolated API-cache checks passed (stale completion, newer request deduplication, capacity). These are source harnesses, not Firebase integration tests. Added repository backup/cache tests, explicit replace confirmation, loaded-snapshot export warning and upload size guard. Existing resume data can still contribute to watch history under the existing resume/history merge policy; no claim of global reset. Real multi-device concurrency, complete server export, and legacy ownership migration remain unverified/not implemented. Scope remains frozen.
