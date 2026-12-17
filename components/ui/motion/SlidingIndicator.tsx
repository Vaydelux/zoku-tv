"use client";

import { useLayoutEffect, useRef } from "react";
import { resolveIndicatorRect, revealIndicatorX } from "@/lib/motion-geometry";

/** A persistent decorative layer; native buttons/links retain state and events.
 * Measure only on selection, structural changes and resize, never per frame.
 */
export function SlidingIndicator({ selected, reveal = false }: { selected: string | null; reveal?: boolean }) {
  const indicatorRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const indicator = indicatorRef.current;
    const track = indicator?.parentElement;
    if (!indicator || !track) return;
    const items = () => Array.from(track.querySelectorAll<HTMLElement>("[data-flow-item]"))
      .filter(item => item.closest(".zoku-flow-track") === track);
    let previous = "";
    const measure = (shouldReveal = false) => {
      const item = items().find(el => el.dataset.flowItem === selected);
      const bounds = track.getBoundingClientRect();
      const rect = item ? resolveIndicatorRect({
        left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height,
        scrollLeft: track.scrollLeft, scrollTop: track.scrollTop, clientLeft: track.clientLeft, clientTop: track.clientTop,
      }, item.getBoundingClientRect()) : null;
      if (!rect || bounds.width <= 0 || bounds.height <= 0) {
        delete track.dataset.flowReady;
        indicator.style.visibility = "hidden";
        previous = "";
        return;
      }
      const signature = [rect.x,rect.y,rect.width,rect.height].join(":");
      if (signature !== previous) {
        indicator.style.width = rect.width + "px";
        indicator.style.height = rect.height + "px";
        indicator.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
        previous = signature;
      }
      indicator.style.visibility = "visible";
      track.dataset.flowReady = "true";
      if (shouldReveal && reveal) {
        const next = revealIndicatorX(track.scrollLeft, track.clientWidth, track.scrollWidth, rect.x, rect.width);
        if (next !== track.scrollLeft) {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          const perf = document.documentElement.dataset.perfMode === "60fps";
          track.scrollTo({left: next, behavior: reduced || perf ? "instant" : "smooth"});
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
