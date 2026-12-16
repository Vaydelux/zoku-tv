/** Trailing coalescing with a fixed deadline: continuous events cannot starve writes. */
export function createProgressWriteWindow<T>(
  delayMs: number,
  maxPending = 32,
  schedule: (callback: () => void, delay: number) => ReturnType<typeof setTimeout> = setTimeout,
  cancel: (timer: ReturnType<typeof setTimeout>) => void = clearTimeout
) {
  const pending = new Map<string, { value: T; timer: ReturnType<typeof setTimeout>; deliver: (value: T) => void }>();
  const flush = (key: string) => {
    const entry = pending.get(key);
    if (!entry) return;
    pending.delete(key);
    cancel(entry.timer);
    entry.deliver(entry.value);
  };
  const drop = (key: string) => {
    const entry = pending.get(key);
    if (!entry) return;
    cancel(entry.timer);
    pending.delete(key);
  };
  return {
    push(key: string, value: T, deliver: (value: T) => void, combine: (old: T, next: T) => T = (_old, next) => next) {
      const entry = pending.get(key);
      if (entry) {
        entry.value = combine(entry.value, value);
        entry.deliver = deliver;
        return;
      }
      if (pending.size >= Math.max(1, maxPending)) flush(pending.keys().next().value!);
      const timer = schedule(() => flush(key), delayMs);
      pending.set(key, { value, timer, deliver });
    },
    drop,
    clear() { for (const key of pending.keys()) drop(key); },
  };
}
