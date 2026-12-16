"use client";

import Link from "next/link";
import { ArrowLeft, Loader2, RotateCcw, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RouteStateShell } from "@/components/RouteStateShell";

interface WatchRouteStateProps {
  loading: boolean;
  testId?: string;
  message?: string;
  unavailableMessage?: string;
}

/** A player-shaped loading placeholder, without mounting any media or external iframe. */
export function WatchRouteState({
  loading,
  testId,
  message = "Checking title availability…",
  unavailableMessage = "This title is unavailable or restricted by the content filter.",
}: WatchRouteStateProps) {
  if (!loading) {
    return (
      <RouteStateShell testId={testId}>
        <div role="alert" className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-[var(--glass-border)] bg-surface p-5 sm:p-8">
          <ShieldAlert aria-hidden="true" className="h-10 w-10 text-primary" />
          <h1 className="text-lg font-semibold text-on-surface">Title unavailable</h1>
          <p className="text-sm leading-relaxed text-on-surface-variant">{unavailableMessage}</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={() => window.location.reload()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--glass-border)] px-4 text-sm font-semibold hover:bg-surface-hover">
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Retry
            </button>
            <Link href="/home" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-contrast">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Home
            </Link>
          </div>
        </div>
      </RouteStateShell>
    );
  }
  return (
    <div data-testid={testId} className="zoku-cinematic-player min-h-dvh w-full bg-background text-on-surface">
      <Navbar />
      <main aria-busy="true" className="w-full min-w-0">
        <section className="w-full bg-background">
          <div className="zoku-theater-stage relative mx-auto flex aspect-video max-h-[calc(100dvh-132px)] min-h-[180px] w-full max-w-[1680px] items-center justify-center overflow-hidden bg-black px-4 text-center">
            <div role="status" className="relative flex flex-col items-center gap-3">
              <Loader2 aria-hidden="true" className="h-7 w-7 animate-spin text-primary motion-reduce:animate-none sm:h-9 sm:w-9" />
              <p className="text-sm font-medium text-white/90 sm:text-base">{message}</p>
              <p className="text-xs text-white/60">Preparing the player</p>
            </div>
          </div>
        </section>
        <div aria-hidden="true" className="mx-auto w-full max-w-[1680px] space-y-4 px-4 py-5 sm:px-6">
          <div className="h-5 w-2/5 max-w-56 rounded-md bg-surface motion-safe:animate-pulse" />
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2].map((item) => <div key={item} className="h-9 w-20 rounded-lg bg-surface motion-safe:animate-pulse sm:w-28" />)}
          </div>
        </div>
      </main>
    </div>
  );
}
