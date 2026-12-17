# Cinematic home acceptance

Approved direction: compact sticky header in normal flow, hero starts below header and shows a responsive backdrop rather than covering the entire copy area, continuous dark scrim, no rectangular overlay. Primary playback action plus three labeled icon actions; carousel indicators in flow; one discovery deck; resume overlay; floating safe-area dock.

## Manual device acceptance

- iOS Safari and installed PWA: at 320/360/390/430 widths, scroll down, return to the top, pull down beyond the top. Header and hero must remain adjacent at rest, no blank strip or overlap. Confirm Safari's native bounce separately (CSS support varies).
- Dark/light, Crimson and other palettes: artwork remains readable, only accent follows theme. Test bright and dark backdrops, portrait fallback, long title, no image, movie/TV and anime. Confirm no action wrap and no hidden category buttons.
- Open inspector, info, add/remove watchlist, switch catalog, sort, resume, remove resume, profile and Zoku Live menu. Check remote D-pad and keyboard focus; play route must keep its original layout and no bottom dock.
- Scroll to last content: dock must not cover last focusable control. Rotate phone and test 768–1023 tablet and desktop/TV.

## Automated evidence

Source contracts in lib/home-layout-contract.test.ts; real browser geometry in scripts/rc-browser-smoke.mjs, only local demo with mock catalogs. Use existing release-test runner. Do not equate build/unit tests with visual acceptance. No GitHub Actions or new paid dependencies.
