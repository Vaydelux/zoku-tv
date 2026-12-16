import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";

interface RouteStateShellProps {
  children: ReactNode;
  testId?: string;
  busy?: boolean;
}

/** Sticky app chrome must be a sibling of the centered state, never its child. */
export function RouteStateShell({ children, testId, busy }: RouteStateShellProps) {
  return (
    <div className="flex min-h-dvh w-full min-w-0 flex-col bg-background text-on-surface" data-testid={testId}>
      <Navbar />
      <main aria-busy={busy || undefined} className="flex flex-1 min-w-0 flex-col items-center justify-center gap-4 px-4 py-8 text-center sm:px-6">
        {children}
      </main>
    </div>
  );
}

export function RouteLoadingState({ message = "Loading…" }: { message?: string }) {
  return (
    <RouteStateShell busy>
      <div role="status" className="flex max-w-sm flex-col items-center gap-3">
        <Loader2 aria-hidden="true" className="h-8 w-8 animate-spin text-primary motion-reduce:animate-none" />
        <p className="text-sm font-medium text-on-surface-variant">{message}</p>
      </div>
    </RouteStateShell>
  );
}
