# Shared provider registry

Edit `providers.json`, increment its integer version and commit to main. Zoku consumes this file at build time; Android consumers can fetch the deployed HTTPS path. Never include credentials, scripts, or tokens. `enabled` is configuration availability, not proof of licensing; existing external records are unverified. Use only authorized content. Disabled Cinezo anime lacks an episode selector. Existing preferences can override default selection/order. Runtime validation rejects malformed routes. The public HTTPS origin is the distribution trust boundary; no independent signing key is configured.

## Domain review (2026-12-16)

1Embed remains on 1embed.cc: available indexed integration documentation specifies that host. The proposed 1embed.lol identity, routes and authorization could not be verified. Do not add a duplicate or assume the same path contract. The live catalog and saved active choices are separate; Settings displays the deployed registry version and catalog totals.

## Optional owner-controlled signature provisioning

Generate a P-256 signing key on the owner's trusted machine outside the repository (for example `openssl ecparam -name prime256v1 -genkey -noout -out /private/path/registry-key.pem`). Never commit the private key or put it in public assets. Run `npm run registry:sign -- /private/path/registry-key.pem` after editing and incrementing providers.json. Commit only providers.json, providers.signed.json and signing-public.pem. Copy the public PEM to Bousygram `app/src/main/assets/extras-provider-signing-public.pem` for the first signed Android release; subsequent remote updates are checked against this locally pinned key. Key rotation requires an explicit trusted client update. `npm run registry:verify` checks the envelope against the exact canonical bytes; prebuild refuses stale or invalid signed envelopes when signing is provisioned. Until the owner provisions a key, unsigned HTTPS mode remains explicitly identified. No private key is generated or retained by this change.

## Registry v2 — VidCore route migration

The existing `vidcore` ID is preserved. The primary host is vidcore.io, with the /movie and /tv routes reported in current third-party documentation (https://moviestreamingapi.com/vidcore/). The old vidcore.net remains an identity alias, not a declared fallback route. vidcore.org is not assumed to be a mirror. Direct playback, service identity and distribution rights are not independently established. 1Embed stays unchanged pending confirmation of its replacement route contract. No private key provisioned; no signed artifact generated.

## Registry v3 — 1Embed migration

Owner-supplied integration examples establish the `.lol` movie and TV path format without the old `/embed/` prefix. Preserve the `1embed` identity; no duplicate or old-host fallback. Use TMDB IDs; IMDb support has not been established for the replacement. Optional autoplay, autonext and color parameters are not forced on users. Live playback and distribution rights remain unverified.
