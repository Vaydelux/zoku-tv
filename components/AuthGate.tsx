"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSessionStore } from "@/stores";
import { getAuthRedirectTarget } from "@/lib/auth-routes";
import { BrandMark } from "@/components/BrandMark";
import { BrandShell } from "@/components/BrandShell";

function AuthGateContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, currentProfile, initializing, bootError } = useSessionStore();
  const [navigationSlow, setNavigationSlow] = useState(false);

  const search = searchParams.toString();
  const nextParam = searchParams.get("next");

  const redirectTarget = useMemo(
    () =>
      getAuthRedirectTarget({
        pathname,
        search: search ? `?${search}` : "",
        user,
        currentProfile,
        initializing,
        nextParam,
      }),
    [pathname, search, user, currentProfile, initializing, nextParam]
  );

  useEffect(() => {
    setNavigationSlow(false);
    if (!redirectTarget || bootError) return;
    router.replace(redirectTarget);
    const timer = window.setTimeout(() => setNavigationSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, [redirectTarget, router, bootError]);

  if (bootError || navigationSlow) {
    return (
      <BrandShell>
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
          <BrandMark size="lg" />
          <h1 className="text-xl font-semibold text-on-surface">Unable to finish starting Zoku TV</h1>
          <p role="alert" className="text-sm leading-relaxed text-on-surface-variant">
            {bootError || "Navigation is taking longer than expected. Retry to continue."}
          </p>
          <button type="button" onClick={() => {
            if (navigationSlow && !bootError && redirectTarget) window.location.assign(redirectTarget);
            else window.location.reload();
          }} className="min-h-11 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-contrast">
            Try again
          </button>
          <p className="text-xs text-on-surface-variant">Your profiles and saved library will not be cleared.</p>
        </div>
      </BrandShell>
    );
  }

  if (initializing || redirectTarget) {
    return (
      <BrandShell>
        <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 px-4">
          <BrandMark size="lg" pulse />
          <span role="status" className="text-xs font-mono uppercase tracking-widest text-on-surface-variant">
            {user ? "Loading profiles…" : "Starting…"}
          </span>
        </div>
      </BrandShell>
    );
  }

  return <>{children}</>;
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <BrandShell>
          <div className="flex min-h-[100dvh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        </BrandShell>
      }
    >
      <AuthGateContent>{children}</AuthGateContent>
    </Suspense>
  );
}
