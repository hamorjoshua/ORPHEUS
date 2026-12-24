import test from "node:test";
import assert from "node:assert/strict";
import { range, shuffle } from "../src/util.js";

test("seeded shuffles reach every order about equally often", () => {
  const counts = new Map();
  const runs = 24000;
  for (let seed = 0; seed < runs; seed++) {
    const order = shuffle(range(4), { seed: Math.imul(seed, 2654435761) >>> 0 }).join();
    counts.set(order, (counts.get(order) ?? 0) + 1);
  }
  assert.equal(counts.size, 24);
  for (const n of counts.values()) assert.ok(n > 800 && n < 1200, `${n} of ${runs}`);
});
