import test from "node:test";
import assert from "node:assert/strict";
import { initRun, simulateAction, legalActions } from "../src/engine.js";
test("seeded runs replay exactly through JSON and only legal actions advance play", () => {
  for (const seed of [1, 19, 75]) {
    let original = initRun(seed),
      random = seed;
    assert.deepEqual(original, initRun(seed));
    assert.throws(() => simulateAction(original, ["invalid"]));
    for (let turn = 0; turn < 380 && !original.result; turn++) {
      const snapshot = JSON.stringify(original),
        actions = legalActions(original);
      assert.ok(actions.length, "nonterminal position has a move");
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      const a = actions[random % actions.length],
        next = simulateAction(original, a);
      assert.equal(JSON.stringify(original), snapshot);
      assert.deepEqual(next, simulateAction(JSON.parse(snapshot), a));
      original = next;
    }
    assert.ok(["Victory", "Defeat"].includes(original.result));
    assert.deepEqual(legalActions(original), []);
  }
});

test("a held token scores and the lowest blocker persists", () => {
  const s = initRun();
  s.phase = "Return";
  s.tokens = [5, 0, 0, 0];
  s.acted = [0, 1, 2, 3];
  s.blockers = [7, 1];
  const scored = simulateAction(s, ["Harvest"]);
  assert.equal(scored.score, 3);
  const next = simulateAction(scored, ["Hold", "Token 1"]);
  assert.equal(next.tokens[0], 5);
  assert.deepEqual(next.blockers, [1]);
  assert.equal(next.round, 2);
});
