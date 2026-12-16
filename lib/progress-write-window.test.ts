import test from "node:test";
import assert from "node:assert/strict";
import { createProgressWriteWindow } from "./progress-write-window";
test("continuous events flush at the original deadline and distinct titles are independent", () => {
  const timers = new Map<number, () => void>();
  let n = 0;
  const scheduler = createProgressWriteWindow<number>(2500, 32,
    cb => { timers.set(++n, cb); return n as unknown as ReturnType<typeof setTimeout>; },
    timer => { timers.delete(timer as unknown as number); });
  const values: number[] = [];
  scheduler.push("one", 1, v => values.push(v));
  scheduler.push("one", 2, v => values.push(v));
  scheduler.push("two", 3, v => values.push(v));
  assert.equal(timers.size, 2);
  timers.get(1)!();
  assert.deepEqual(values, [2]);
  scheduler.drop("two");
  assert.equal(timers.size, 0);
  scheduler.push("three", 4, v => values.push(v));
  scheduler.clear();
  assert.equal(timers.size, 0);
});
