# Zoku TV — remaining release qualification

Design and provider scope frozen. No GitHub Actions or new paid infrastructure.

## Large backup recovery

- Keep the original JSON export. Do not replace a library using a partial export.
- For an oversized v1 library file, from a checkout run:
  `node scripts/split-library-backup.mjs "path/to/backup.json" "recovery-parts"`
- The tool operates locally, does not contact Firebase, and refuses an existing output folder. It partitions records without editing their contents. Import each output JSON using **Merge**, confirm each result, and retry only failed parts. Never use Replace for a part. The original 400-document atomic change limit remains; each part is limited to 250 records and 1.8 MB to leave room for ordinary merge overhead. Collection count/item limits still apply; resolve conflicts manually instead of discarding data.
- A series of Merge imports is not one atomic transaction. This does not restore Continue Watching, unsynced progress, or episode progress, which are not in the library backup.

## Legacy data

Account-qualified cache keys are active. Old profile-only data is deliberately preserved and excluded. Do not automatically copy it into another account, clear browser storage, or send private data to third parties. Recovery requires verified original account/profile ownership; where ownership cannot be proven, keep the original browser data and use the confirmed server export. No automatic legacy migration is authorized.

## Release checks

Use Node 24.12+ (major 24), then `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and the local demo browser smoke script. Run `npm audit --omit=dev` and review dev dependency findings separately; never apply forced upgrades without review. Check the actual production commit and runtime logs.

Physical-device acceptance: 320/390px footer clearance and search, mobile keyboard, voice search, light/dark, profile A→B→A and sign-out, actual playback/resume and completion, manual merge and replace on a disposable profile, PWA installation/update, TV remote focus. Two-device tests must cover newer progress and explicit reset, stale snapshots, and simultaneous edits. Never test destructive replacement against the only copy of a real library.

Do not claim full security certification from compilation or isolated harnesses. Dependency alerts endpoints were inaccessible; full registry audit and actual device/Firestore tests remain open. Multi-device synchronization is improved but is not serializable or conflict-free. Performance measurements need representative physical hardware and a browser trace.

## Stop condition

Fix reproducible release-blocking defects, preserve known-good deployment, and close only gates supported by evidence. No speculative redesign.

## Current evidence

See [release-stabilization.md](./release-stabilization.md) for the verified production baseline and open gates. Do not repeat speculative hardening passes after public production qualification; use the outstanding acceptance checks and log reproducible defects instead.

## Episode synchronization retry acceptance

On a disposable profile, disconnect network during episode progress or reset, reload, reconnect, and verify the latest event reaches Firestore. A newer event must remain queued when an older in-flight acknowledgment completes. Switch accounts and confirm no pending records are sent to another account. Delete the disposable profile and confirm its pending keys are removed. Simulate storage quota failure; memory-only retry is not durable across reload. Real clock skew and concurrent tabs are not fully resolved. Watch History and Continue Watching still use their existing persistence paths.

## M1/M2 checkpoint

App db851fb0b4eccdb2c0ba85d91bd334aee3544061: build 40s, READY; 10 isolated journal checks. Watch History and Continue Watching now retry explicit pending operations, not entire caches. No permanent server-side tombstones or atomic cross-collection pair. Real offline/reload and two-device acceptance remain required. Build reported one high-severity npm vulnerability; run `npm run release:audit` for separate production/full reports, investigate advisory and apply only reviewed compatible patches. Report-only prebuild diagnostic has a bounded timeout; unavailable reports are not passes. No forced upgrades.

Next build first-load JS estimates: shared 103 kB, home 428 kB, watchlist 417 kB, anime detail 403 kB, search 369 kB, settings 371 kB, episode watch 373 kB. These are static estimates, not field performance. Measure route navigation, interaction latency, long tasks and heap on representative device before changing rendering architecture.

## Isolated repository test qualification

Use `npm run release:test` for the isolated local-demo suite (explicit environment allowlist, no production Firebase credentials, TAP output). The first build-environment test diagnostic timed out; do not interpret it as a pass. The earlier subprocess inherited deployment environment variables, so backend contact is unverified; review Firebase auth and audit activity for the test interval if applicable. Never run local-demo fixture tests with production configuration. Do not delete real accounts or data as cleanup without verifying ownership. Live device and Firestore acceptance require a separately authorized disposable test profile.

## Regression checkpoint

The isolated runner on 3617cf959f4e418c482fa3195034f7fb02b309bc finished 269/270 tests (61 files), no skips/cancellations. The sole failed fixture used a plain-text response for an image and an obsolete cache name. Corrected fixture and extended negative cache-policy/cap tests without altering the worker. Both dependency audit scopes returned zero known vulnerabilities. A successful subsequent test report is required to close M3 automated qualification; actual browser/device acceptance remains separate.

## Latest verified baseline

See [release-acceptance.md](./release-acceptance.md): 272/272 isolated tests and both audit scopes passed on 576fb982c05c9089b4b27c41495a2dfc9df827a4; READY production. Remaining work is device/live acceptance, targeted defects and actual performance measurement. No speculative expansion.

## Manual operation acceptance

On a disposable profile with history and resume records, mark watched/unwatched, delete one history item, and Watch Again while offline; reload and reconnect. Verify history and resume agree, zero progress remains zero, and unrelated titles are retained. On a second device save newer progress before reconnecting the first: neither document should be overwritten by a rejected older paired mutation. Exercise episode reset separately. Bulk clear remains limited to the loaded list; do not claim a complete account history erase. No legacy cache transfer is authorized without verified original ownership.
