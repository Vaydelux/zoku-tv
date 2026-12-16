# Release acceptance and maintenance baseline

Date: 2026-12-17 (Asia/Manila). Qualified application revision: `576fb982c05c9089b4b27c41495a2dfc9df827a4`. Vercel deployment: `dpl_jjMf4KsvQtyEz1oG5t6VpwBE9Y8S`, READY, production alias https://zoku-tv.vercel.app. Build completed in 48 seconds.

## Verified release evidence

- Isolated full repository test run (Node/tsx, explicit environment allowlist): 61 files, 34 suites, 272 tests, 272 passed, 0 failed, 0 skipped, 0 cancelled, 0 todo. The previous single failing service-worker fixture used text/plain instead of image/png and an obsolete cache version. Corrected fixture plus negative-cache and capacity tests, production worker unchanged.
- Both npm audit scopes (production and all): zero known vulnerabilities. websocket-driver 0.8.3 remains pinned with registry integrity; no new dependencies.
- Public production probes during this checkpoint: 11/11 HTTP 200, including home/entry, login, signup, v9 worker, favicon, manifest, explicit SVG/PNG icons, empty-theme icon privacy, adult preference default and health. Probes were made during the rollout; the application code was identical in the fixture-only successor. Health reports ok; this does not establish live Firebase read/write acceptance.
- Runtime error/fatal query: no matching logs in 2026-12-16T19:20:03Z–19:50:03Z. No client-side error claim.
- GitHub Actions push runs for application revision: 0.
- Existing paired-progress and telemetry checks are supplemented by the full suite, not a substitute for authenticated acceptance.

## Remaining acceptance and engineering boundaries

| Priority | Gate | Disposition |
|---|---|---|
| P1 | Authenticated browser and disposable-profile live Firebase | Open; no real-user test access authorized |
| P1 | Mobile/TV playback, resume, install and navigation | Open; representative physical device required |
| P1 | Two-device/offline concurrency | Open; verify pending mutation recovery, conflicts and clock skew |
| P1 | Manual-operation consistency and server deletion markers | Deferred pending reproducible defect evidence; normal playback pair is transactional, manual actions and episode records remain separate |
| P1 | Owner-confirmed legacy-only data recovery | Conditional manual process; never auto-assign ambiguous caches |
| P2 | Route rendering, latency and heap benchmarks | Open; prior Next.js static size baseline and reduced diagnostic overhead are not physical measurements |
| P2 | Dependency security | Passed for this exact revision, re-audit on future changes |

Local runtime Node 22.16.0, Chromium installed, but GitHub/npm registry DNS unresolved; full local browser smoke cannot run without checkout/dependencies. First earlier pre-isolation test subprocess inherited production build environment; backend contact unknown. Review Firebase auth/audit activity if available; do not delete data without confirmed ownership. Isolated runner now strips deployment secrets. Provider registry signature not provisioned; existing fixed HTTPS trust boundary remains.

## Maintenance policy

Freeze feature/design/provider scope. Main only; no GitHub Actions or paid infrastructure. Preserve the known-good application SHA and deployment. Before accepting application changes run the isolated suite and both audit scopes, verify successful build and exact production alias, then smoke public endpoints and inspect runtime errors. Do not interpret unavailable audit/test evidence as a pass. If a new reproducible regression is severe, revert only the offending change or restore known-good deployment; do not overwrite user data. Keep manual destructive acceptance on a disposable profile. Update this evidence when a substantive release changes the qualified revision. Full device acceptance remains open; this is an automated-release baseline, not unconditional completion or security certification.

## Manual-operation consistency candidate

Individual Mark Watched/Unwatched, history deletion and Watch Again now use a paired history/resume mutation. Explicit unwatch clears prior resume seconds. Episode reset, bulk operations and physical deletion without a server tombstone remain separate boundaries. Qualify the new candidate with the full isolated suite and actual disposable-profile tests before claiming complete multi-device acceptance.
