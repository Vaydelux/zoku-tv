/** Static Zoku canvas, shared by entry and authenticated routes. */
export function AmbientBackground() {
  return (
    <div aria-hidden="true" className="zoku-ambient-aura pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="zoku-pattern-layer" />
    </div>
  );
}
