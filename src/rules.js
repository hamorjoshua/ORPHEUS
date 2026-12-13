import { range, sum, shuffle, take } from "./util.js";
import { id } from "./info.js";
const deep = id === 10,
  relay = id === 9;
export const edges = [
  [1, 2, 3],
  [0, 2, 4, 5],
  [0, 1, 3, 5],
  [0, 2, 5, 6],
  [1, 5, 7],
  [1, 2, 3, 4, 6, 8],
  [3, 5, 9],
  [4, 8],
  [5, 7, 9],
  [6, 8],
];
const priorities = [
  [5, 2, 8],
  [1, 4, 7],
  [3, 6, 9],
  [2, 5, 1],
  [4, 1, 8],
  [6, 3, 8],
  [5, 1, 3],
  [2, 4, 6],
  [8, 5, 7],
  [1, 3, 2],
];
export function initial(seed = 1) {
  const s = {
    seed,
    round: 1,
    score: 0,
    home: 0,
    tokens: [0, 0, 0, 0],
    acted: [],
    blockers: [],
    phase: "Placement",
    yields: [
      0,
      ...Array(3).fill(relay ? 0 : 1),
      ...Array(3).fill(deep ? 3 : 2),
      ...Array(3).fill(deep ? 6 : relay ? 5 : 4),
    ],
  };
  if (id === 8) s.shifts = 3;
  s.deck = shuffle(range(10), s);
  return s;
}
export function paths(s) {
  const seen = [s.home];
  for (const n of seen)
    for (const v of edges[n])
      if (!seen.includes(v) && !s.blockers.includes(v)) seen.push(v);
  return seen;
}
const live = (s) => range(4).filter((i) => s.tokens[i] >= 0);
function block(s) {
  if (!s.deck.length) s.deck = shuffle(range(10), s);
  const pick = [...priorities[s.deck.shift()], ...range(10)].find(
    (n) => n !== s.home && !s.blockers.includes(n) && !s.tokens.includes(n),
  );
  if (pick !== undefined) s.blockers.push(pick);
}
export function choices(s) {
  const result = [],
    connected = paths(s);
  if (s.phase === "Extract")
    return ["Hold", "Extract"].map((a) => [a, "Token " + (s.acted[0] + 1)]);
  if (s.phase === "Return") {
    result.push(["Harvest"]);
    if (id === 8 && s.shifts > 0 && !s.shifted)
      for (const i of s.acted) result.push(["Shift anchor", "N" + s.tokens[i]]);
    if (relay)
      for (const i of s.acted.filter((i) => !connected.includes(s.tokens[i])))
        for (const n of edges[s.tokens[i]].filter((n) =>
          s.blockers.includes(n),
        ))
          result.push(["Sacrifice", "N" + s.tokens[i], "Breach N" + n]);
    return result;
  }
  const unused = live(s).filter((i) => !s.acted.includes(i));
  if (!deep && s.acted.length) result.push(["Finish placement"]);
  for (const i of deep ? unused : unused.slice(0, 1)) {
    const p = s.tokens[i];
    if (deep) result.push([p === 0 ? "Skip" : "Stay", "Token " + (i + 1)]);
    for (const n of deep ? edges[p] : range(10))
      if (n !== s.home && !s.tokens.includes(n) && !s.blockers.includes(n))
        result.push([
          "Deploy" + (deep && p ? " / move" : ""),
          "Token " + (i + 1),
          "N" + n,
        ]);
  }
  return result;
}
function finish(s) {
  if (!live(s).length) s.result = "Defeat";
  else if (s.round === 8)
    s.result = s.score >= (deep ? 32 : relay ? 26 : 28) ? "Victory" : "Defeat";
  else s.round++;
  s.blockers = deep && s.blockers.length ? [Math.min(...s.blockers)] : [];
  s.acted = [];
  s.shifted = false;
  s.phase = "Placement";
}
export function resolve(s, [a, b, c]) {
  if (a === "Finish placement") {
    s.phase = "Return";
    return;
  }
  if (a === "Shift anchor") {
    s.yields[s.home] = 1;
    s.home = +b.slice(1);
    s.shifts--;
    s.shifted = true;
    return;
  }
  if (a === "Sacrifice") {
    const i = s.tokens.indexOf(+b.slice(1));
    s.tokens[i] = -1;
    take(s.acted, i);
    take(s.blockers, +c.slice(8));
    return;
  }
  if (a === "Harvest") {
    const connected = paths(s);
    for (const i of [...s.acted]) {
      const n = s.tokens[i];
      if (!connected.includes(n)) {
        s.tokens[i] = -1;
        take(s.acted, i);
      } else {
        s.score += s.yields[n];
        if (!deep) s.tokens[i] = s.home;
      }
    }
    if (!deep) {
      for (const i of live(s)) s.tokens[i] = s.home;
      s.yields[s.home] = 0;
    }
    if (deep && (s.acted = s.acted.filter((i) => s.tokens[i] > 0)).length)
      s.phase = "Extract";
    else finish(s);
    return;
  }
  if (s.phase === "Extract") {
    const i = s.acted.shift();
    if (a === "Extract") s.tokens[i] = 0;
    if (!s.acted.length) finish(s);
    return;
  }
  const i = +b.slice(6) - 1;
  if (c) s.tokens[i] = +c.slice(1);
  s.acted.push(i);
  if (a !== "Skip") block(s);
  if (
    s.acted.length === live(s).length ||
    (!deep &&
      !range(10).some(
        (n) => n !== s.home && !s.tokens.includes(n) && !s.blockers.includes(n),
      ))
  )
    s.phase = "Return";
}
