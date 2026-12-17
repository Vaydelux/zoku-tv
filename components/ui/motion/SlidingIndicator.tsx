"use client";

import { useLayoutEffect, useRef } from "react";
import { resolveIndicatorRect, revealIndicatorX } from "@/lib/motion-geometry";

/** A persistent decorative layer; native buttons/links retain state and events.
 * Measure only on selection, structural changes and resize, never per frame.
 */
export function SlidingIndicator({ selected, reveal = false }: { selected: string | null; reveal?: boolean }) {
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const previous = useRef<{ selected: string | null; signature: string } | null>(null);
  useLayoutEffect(() => {
    const indicator = indicatorRef.current;
    const track = indicator?.parentElement;
    if (!indicator || !track) return;
    const items = () => Array.from(track.querySelectorAll<HTMLElement>("[data-flow-item]"))
      .filter(item => item.closest(".zoku-flow-track") === track);
    const measure = (selectionEffect = false) => {
      const item = items().find(el => el.dataset.flowItem === selected);
      const bounds = track.getBoundingClientRect();
      const rect = item ? resolveIndicatorRect({
        left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height,
        scrollLeft: track.scrollLeft, scrollTop: track.scrollTop, clientLeft: track.clientLeft, clientTop: track.clientTop,
      }, item.getBoundingClientRect()) : null;
      if (!rect || bounds.width <= 0 || bounds.height <= 0) {
        delete track.dataset.flowReady;
        delete track.dataset.flowAnimate;
        indicator.style.visibility = "hidden";
        indicator.style.width = "0px";
        indicator.style.height = "0px";
        indicator.style.transform = "none";
        previous.current = null;
        return;
      }
      const signature = [rect.x,rect.y,rect.width,rect.height].join(":");
      const last = previous.current;
      const selectionChanged = last !== null && last.selected !== selected;
      const geometryChanged = last?.signature !== signature;
      if (geometryChanged) {
        // Animate only actual selection changes; first placement, responsive
        // reflow and hidden-to-visible recovery must align before paint.
        if (selectionChanged && selectionEffect) track.dataset.flowAnimate = "true";
        else delete track.dataset.flowAnimate;
        indicator.style.width = rect.width + "px";
        indicator.style.height = rect.height + "px";
        indicator.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
      }
      previous.current = { selected, signature };
      indicator.style.visibility = "visible";
      track.dataset.flowReady = "true";
      if (reveal && (selectionEffect || geometryChanged)) {
        const next = revealIndicatorX(track.scrollLeft, track.clientWidth, track.scrollWidth, rect.x, rect.width);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const root = document.documentElement.dataset;
        const fast = root.perfMode === "60fps" || root.tvWebview === "true";
        // A new selection also cancels a stale smooth scroll when its target
        // happens to equal the current scroll offset.
        if (next !== track.scrollLeft || selectionChanged) {
          track.scrollTo({left: next, behavior: selectionChanged && selectionEffect && !reduced && !fast ? "smooth" : "instant"});
        }
      }
    };
    measure(true);
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure());
    const observe = () => { resize?.disconnect(); resize?.observe(track); items().forEach(item => resize?.observe(item)); };
    observe();
    const mutation = typeof MutationObserver === "undefined" ? null : new MutationObserver(() => { observe(); measure(); });
    mutation?.observe(track, {childList: true, subtree: true});
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => { resize?.disconnect(); mutation?.disconnect(); window.removeEventListener("resize", onResize); };
  }, [selected, reveal]);
  return <span ref={indicatorRef} className="zoku-flow-indicator" aria-hidden="true" />;
}
