# Zoku TV — release stabilization checkpoint

Date: 2026-12-17 (Asia/Manila). Application SHA: 8b09b3c47f849613a6f66adecb6087e2a1d7b0e9. Deployment: dpl_3Tny73DdH1mricEn8aedDrZmcnVT. Production alias: https://zoku-tv.vercel.app. State: READY. Previous known-good: f29ceb3e83b35f16dfaf44c5786c4380b4cbbf7c.

## Verified evidence
- Vercel build: 39s, compilation 8.7s, type checking and 13/13 static pages complete, deployed production alias confirmed.
- 10/10 read-only production probes returned 200: /, /login, /signup, /sw.js (public-v9), /favicon.ico, Matcha light standalone manifest (private/no-store), explicit Liquid Glass dark SVG icon (public), explicit Matcha light PNG (public), empty-theme icon (private/no-store), /api/adult-content (filterEnabled true, no-store).
- Production error/fatal query: no matching records for 2026-12-16 18:48:13Z–19:18:13Z. Initial 1h query rejected by Hobby retention; 30m query succeeded. No assertion about client errors or unobserved traffic.
- Six native Node URL assertions passed using the exact committed origin function body with TypeScript annotations omitted (HTTPS subdomain, exact domain, HTTP, deceptive suffix, null, credentials). This supplements the 13/14 source harness result whose remaining assertion could not execute without URL in the connector isolate. Not the full suite.
- Previous split-backup harness: 4/4 mocked checks, 503 records preserved in 250/250/3 parts.
- Latest application commit: zero GitHub Actions push workflow runs. No dependency or application changes in this evidence checkpoint.

## Remaining gates and disposition

| Gate | Status | Required evidence |
|---|---|---|
| Production availability | PASS | Exact commit, alias, HTTP probes and build |
| Public PWA endpoints | PASS | Worker version, MIME and cache policy |
| Full automated suite | OPEN / environment-blocked | Node 24.12+ <25, npm ci, npm run validate |
| Dependency audit | OPEN / environment-blocked | npm audit --omit=dev plus review dev findings; previous alert endpoints unavailable |
| Authenticated browser acceptance | OPEN | Disposable test account/profile, local demo browser smoke |
| Mobile/TV playback and install | OPEN | Physical devices, viewport/keyboard, playback, resume and PWA |
| Multi-device concurrency | OPEN | Simultaneous edits, progress/reset and stale snapshot tests |
| Legacy recovery | CONDITIONAL | Original account/profile ownership proven; never automatically migrate ambiguous legacy caches |
| Performance | OPEN | Actual browser trace on representative low-end hardware |

The current runtime has Node v22.16.0 and cannot resolve github.com or registry.npmjs.org; Chromium is present but cannot run the actual application without checkout/dependencies. No full browser run or registry vulnerability assessment was completed. Vercel prebuild also reports provider registry signature not provisioned; fixed HTTPS origin remains the existing trust boundary. No signing credentials or provider changes are authorized by this checkpoint.

## Release decision

Production operational, stabilization qualified for the observed public checks, not fully accepted or security-certified. Keep main as the sole development branch, retain prior known-good deployment, do not introduce speculative changes or paid tooling. Reopen source only for reproducible release-blocking defects. Use docs/operations/remaining-hardening.md for recovery and acceptance, with destructive tests only on disposable profiles.

## Subsequent synchronization candidate

The episode-progress conflict guard is a new application candidate after this checkpoint, not a certification of all multi-device behavior. Validate normal progress, completion, reset and older-event rejection on a disposable profile. A failed offline transaction retains account-qualified local data; cloud retry is not guaranteed. Prior known-good application remains the fallback until the candidate is qualified.

## Superseding evidence

[Release acceptance and maintenance baseline](./release-acceptance.md) supersedes the earlier automated-suite and dependency-audit blockers. Physical-device and authenticated acceptance remain open.
