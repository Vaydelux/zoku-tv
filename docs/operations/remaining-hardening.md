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
