import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./cinematic.css";
import "./motion.css";
import { AmbientBackground } from "@/components/AmbientBackground";
import { DEFAULT_PATTERN_ID } from "@/lib/background-patterns";
import { ClientInitializer } from "@/components/ClientInitializer";
import { AuthGate } from "@/components/AuthGate";
import { SiteChrome } from "@/components/SiteChrome";
import { TVSpatialNavProvider } from "@/components/TVSpatialNavProvider";
import { DEFAULT_THEME_ID } from "@/lib/themes";
import { getPwaIconUrl, getManifestUrl } from "@/lib/pwa-brand";
import { INLINE_FETCH_AND_EXTENSION_GUARD_SCRIPT } from "@/lib/runtime-guards";

export const metadata: Metadata = {
  title: "Zoku TV - Infinite Streaming Portal",
  description:
    "Zoku TV — cinematic discovery for movies, series and anime, with Zoku Live controls, personal profiles, watchlists and 25 adaptive themes.",
  applicationName: "Zoku TV",
  manifest: getManifestUrl(DEFAULT_THEME_ID),
  appleWebApp: {
    capable: true,
    title: "Zoku TV",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
      { url: getPwaIconUrl(64, DEFAULT_THEME_ID), sizes: "any", type: "image/svg+xml" },
    ],
    apple: [{ url: getPwaIconUrl(180, DEFAULT_THEME_ID, false, "dark", "png"), sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#10121B",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME_ID}
      data-bg-pattern={DEFAULT_PATTERN_ID}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Runtime stylesheet loading keeps builds independent of Google Fonts availability. */}
        <link rel="preconnect" href="https://image.tmdb.org" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: INLINE_FETCH_AND_EXTENSION_GUARD_SCRIPT,
          }}
        />
      </head>
      <body
        className="antialiased min-h-dvh bg-background text-on-surface"
        suppressHydrationWarning
      >
        <AmbientBackground />
        <ClientInitializer />
        <TVSpatialNavProvider />
        <AuthGate>
          <SiteChrome>{children}</SiteChrome>
        </AuthGate>
      </body>
    </html>
  );
}
