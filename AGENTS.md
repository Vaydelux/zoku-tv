# AGENTS.md — Zoku TV engineering handoff

## Current mission
Implement and finalize the approved **Zoku Cinematic** native branding refactor, replacing iOS imitation while preserving product behavior. Read [frozen plan](docs/roadmap/zoku-cinematic-native-design.md) before editing. This is the active design authority; older roadmap/design docs are historical where inconsistent.

## Execution rules
- main only; incremental coherent commits, no force push; use expected-head protection. No GitHub Actions (use [skip ci] on commits). Vercel main deployment only; no new paid infrastructure or dependencies.
- Start at first unchecked P0 item; batch related work, avoid speculative features and unnecessary tests/docs. Review source before edits. Preserve canonical SVG, 25 themes and saved IDs, auth/profile isolation, content eligibility, Kids Mode, PWA, existing providers and playback. Do not widen trust boundaries.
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
| P2 | Cross-route UI consistency | Implemented; qualification pending | shared card/dialog/control radii, entry/settings/library/detail/error surfaces, Zoku copy, documentation; browser review pending |
| P3 | Build, browser smoke, Vercel production and freeze | Next | inspect production build for this batch and record actual results; no authenticated/device evidence yet |

## Completion gates
Functional integrated app, installable PWA, production build ready, critical user journeys and responsive presentation verified to extent environment permits. Record manual/device gaps separately; do not falsely certify enterprise readiness or browser acceptance. No exhaustive environment-only validation gate. Final response includes built changes, production link, exact commit, actual verification, missing items, and freeze decision.

## Resume procedure
1. Read this file and frozen plan; check main SHA, current deployment, working diff.
2. Execute first pending batch and related independent changes; no new feature scope.
3. Check relevant build/critical behavior; commit source plus updated ledger; inspect Vercel status at meaningful checkpoints.
4. Continue through P3; update design-system/README and freeze. 

### P0 checkpoint
- Parent 1602ab1; this source batch changes theme and material foundation, root canvas, pattern defaults, metadata and theme studio. Existing stored `none` and all original theme/pattern IDs remain valid. Default palette changes by approved direction; existing default-ID users receive Zoku Nocturne. Tests updated but not run locally. Remaining UI naming and component styles proceed in P1/P2. Do not claim visual acceptance before browser evidence.

### P1 checkpoint
- Parent e8c58e3; source batch applies structured header, anchored mobile nav, Zoku Live and both active hero components, dark local contrast zone, browse control styling. Internal component names/test IDs remain compatible. No browser evidence yet; build pending. Next P2 cross-route consistency and P3 qualification.

### P2 checkpoint
- Parent 6ff0ba08f91a1ab8e4473c04860d07d6ae9f64d4; P0 and P1 deployments READY (dpl_78EoBdXynpGk1wg2CpS2qgJmoipL and dpl_2tsaUrhNL5tXXXZDMEmpLgJTupH8). P2 normalizes shared card, panel and action geometry, reduces unnecessary action-strip blur, updates user-facing Zoku copy across auth, settings, footer, search/discover/library and detail surfaces, and refreshes design-system/README. Internal legacy CSS classes remain compatibility selectors. No domain logic or provider changes. P2 Vercel build and actual browser/device acceptance pending. Next: P3 release qualification; address actual regressions only.
