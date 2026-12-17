export interface MotionRect { left: number; top: number; width: number; height: number }
export interface MotionTrack extends MotionRect { scrollLeft: number; scrollTop: number; clientLeft: number; clientTop: number }
/** Convert viewport rectangles into the track's absolute-positioning coordinates. */
export function resolveIndicatorRect(track: MotionTrack, item: MotionRect) {
  if (![track.left, track.top, track.scrollLeft, track.scrollTop, track.clientLeft, track.clientTop,
    item.left, item.top, item.width, item.height].every(Number.isFinite) || item.width <= 0 || item.height <= 0) return null;
  return { x: item.left - track.left + track.scrollLeft - track.clientLeft,
    y: item.top - track.top + track.scrollTop - track.clientTop,
    width: item.width, height: item.height };
}
export function revealIndicatorX(scroll: number, visible: number, total: number, x: number, width: number) {
  if (visible <= 0 || total <= visible) return scroll;
  const desired = x < scroll ? x : x + width > scroll + visible ? x + width - visible : scroll;
  return Math.max(0, Math.min(total - visible, desired));
}
