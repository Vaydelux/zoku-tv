"use client";

import { usePathname } from "next/navigation";
import { isBrandRoute } from "@/lib/auth-routes";

/** Single static canvas; entry routes reserve a calm area for account controls. */
export function AmbientBackground() {
  const pathname = usePathname();
  return (
    <div aria-hidden="true" data-canvas-context={isBrandRoute(pathname) ? "entry" : "app"} className="zoku-ambient-aura pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="zoku-pattern-layer" />
    </div>
  );
}
