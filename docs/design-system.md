# Zoku TV — Zoku Cinematic design system

Active visual authority: [frozen implementation specification](roadmap/zoku-cinematic-native-design.md). Engineering checkpoints and acceptance: [AGENTS.md](../AGENTS.md).

## Identity and compatibility
Zoku TV uses the canonical geometric mark in lib/zoku-logo.ts and BrandMark. The signature Zoku Nocturne palette uses ink #10121B, graphite #202431, signal #EF476F and warm accent #FFAE45. Its historical theme-liquid-glass ID and aliases are retained to avoid resetting saved profile settings. All 25 themes support light/dark appearance; entry screens respect the saved pre-auth theme, authenticated screens use the active profile. No change to authentication, catalog eligibility, providers or profile storage is intended.

## Foundation
- lib/themes.ts is the existing runtime palette resolver; app/globals.css contains the SSR defaults and shared material rules. --background, --surface, --primary, --primary-contrast, --on-surface, --on-surface-variant, --glass-border and --button-gradient are semantic values. Preserve foreground contrast per palette, not a fixed white foreground.
- Shared radii: control 12px, card 16px, panel/menu 20px, sheet 24px. Use existing responsive cinematic gutters. Legacy material class names and test IDs remain for compatibility, not visible branding.
- Use installed body/display/mono fonts; no added font dependency. Strong content hierarchy, restrained material blur, static decorative layers, keyboard focus and reduced-motion support.
- lib/background-patterns.ts controls one global canvas layer (AmbientBackground in root layout). Nine choices; Zoku Ribbon is default for unconfigured users, explicit Pure Canvas/none retained. Existing pattern IDs stay stable. The same definition is used for previews and runtime canvas.

## Navigation and hero
Navbar and MobileTabBar preserve route destinations and actions. Mobile bottom navigation is anchored to the viewport with safe-area padding. Zoku Live retains activity, appearance and playback controls without imitating OS status chrome. Do not attempt to hide actual device status bars.
Movie and active anime heroes share a local dark artwork scrim and foreground, irrespective of page appearance, avoiding the pale blanket overlay. Keep artwork unfiltered; contrast support is localized to text, not actual playback. CTA, metadata and secondary controls use shared visual rules. HomeBrowseShell provides catalog selection, scrollable filters and sorting.

## Cards, dialogs and route states
CinematicMediaCard and CinematicContinueWatchingCard share card radius and restrained action surfaces. Primitives, FloatingMenu, QuickInspectorDrawer, CommandPalette, settings, authentication, detail and library surfaces use semantic material and radius tokens. Keep native toggle shapes and genuine badges where appropriate. Preserve accessibility roles, focus restoration, scroll locks, route URLs and content gates. Watch player controls must remain readable and not intercept playback when hidden.

## Qualification
Targets: 320/390/768/1024/1440/1920 widths and short landscape, light/dark, representative themes, keyboard/D-pad, reduced motion, PWA and real authentication. Contrast targets WCAG AA (4.5:1 normal text, 3:1 large text and essential controls). Do not claim measured compliance or device acceptance without evidence. See AGENTS.md for actual build and browser verification status.

## Visual acceptance correction
Hero copy uses explicit local cinematic foreground regardless of root appearance, and Tailwind semantic color aliases are inline so local token overrides resolve correctly. Patterns use a visible 48px ribbon lattice and stronger responsive opacity, including in 60fps/TV performance mode; explicit none still disables the layer. Twenty-three dark palettes share Nocturne ink/graphite foundations, retaining their own accents; Crimson Cinema and Platinum Frost retain specialized bases. All 25 use the pearl light canvas.
