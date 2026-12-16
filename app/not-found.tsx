import Link from "next/link";
import { Bookmark, Compass, Home, Search } from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <div className="app-page-shell relative flex min-h-dvh items-center justify-center px-4 py-16 text-on-surface">
      <AmbientBackground />
      <div className="liquid-glass-elevated relative z-[1] w-full max-w-lg rounded-[30px] p-6 space-y-5 text-center sm:p-8 animate-slide-up">
        <div className="flex justify-center">
          <Link href="/home" aria-label="Zoku TV Home">
            <BrandMark size="md" />
          </Link>
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold tracking-wider text-primary tabular-nums">
            404
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-on-surface text-balance">
            This title or route could not be found
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            The link may have moved or been removed from the catalog. Jump back in from any destination below.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <Link
            href="/home"
            data-tv-focusable="true"
            className="liquid-glass-cta inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
          <Link
            href="/search"
            data-tv-focusable="true"
            className="liquid-glass-pill inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-on-surface hover:text-primary transition-colors"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Search
          </Link>
          <Link
            href="/genres"
            data-tv-focusable="true"
            className="liquid-glass-pill inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-on-surface hover:text-primary transition-colors"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Genres
          </Link>
          <Link
            href="/watchlist"
            data-tv-focusable="true"
            className="liquid-glass-pill inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-on-surface hover:text-primary transition-colors"
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            Watchlist
          </Link>
        </div>
      </div>
    </div>
  );
}
