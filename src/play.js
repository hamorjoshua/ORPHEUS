import { id } from "./info.js";
import { paths } from "./rules.js";
import { simulateAction } from "./engine.js";
import { map, nodeList } from "./map.js";
import { pick, caption, row, icon, option, sum } from "./pieces.js";
const shifting = id === 8,
  relay = id === 9,
  deep = id === 10;
const target = shifting ? 28 : relay ? 26 : 32;
const active = (s) => s.tokens.filter((n) => n >= 0).length;
// After a shift, unplaced reserve tokens still carry the old home ID until harvest.
const deployed = (s, i) => (deep ? s.tokens[i] > 0 : s.acted.includes(i));
const outside = (s) =>
  s.tokens.filter((n, i) => deployed(s, i) && n !== s.home);
const unsafe = (s) => outside(s).filter((n) => !paths(s).includes(n));
const income = (s) =>
  sum(
    s.acted
      .map((i) => s.tokens[i])
      .filter((n) => paths(s).includes(n))
      .map((n) => s.yields[n]),
  );
const token = (i) => "Token " + (i + 1);
export const objective = `Score ${target} in 8 rounds. Keep a path home.`;
export const guide = [
  ...(deep
    ? [
        [
          "Start close to home",
          "Choose any unused token, then tap an adjacent node. Skip a token at home to avoid a draw. A token held outside can move one edge or stay.",
        ],
        [
          "Anticipate blockers",
          "Every action away from home draws a blocker, even staying still. The lowest numbered blocker survives the round.",
        ],
      ]
    : [
        [
          "Place a token",
          "Tap an empty node. Its number is the point value if you harvest it. After each placement a blocker lands. You may stop after one placement.",
        ],
        [
          relay ? "Lock a junction" : "Watch the paths",
          relay
            ? "The first ring pays nothing, but a token there keeps the junction clear of blockers. Outer nodes pay 5 each."
            : "Your pieces can use any open path back home. Outer nodes pay 4 each. Dashed lines show broken routes.",
        ],
      ]),
  [
    "Check the return",
    "Open routes may pass through empty nodes. Each reachable token scores its node value. Disconnected tokens are lost permanently at harvest. Lose all tokens and the run ends.",
  ],
  shifting
    ? [
        "Shift the anchor",
        "Before harvest, you may spend one of three charges to move home to a placed token. It scores there this round. Compare the new paths before shifting.",
      ]
    : relay
      ? [
          "Break a blockade",
          "Before harvest you can permanently give up a disconnected token to clear an adjacent blocker. Check which tokens this saves. Repeat while possible.",
        ]
      : [
          "Hold or extract",
          "After scoring, hold a connected token to start deeper next round, or extract it to home. Either way you keep its points.",
        ],
];
export const stats = (s) => [
  ["Round", s.round, 8, "hourglass"],
  ["Score", s.score, target, "trophy"],
  ["Tokens", active(s), 4, "circle-dot", active(s) === 1],
  ...(shifting ? [["Shifts", s.shifts, 3, "anchor"]] : []),
];
export const ending = (s) =>
  s.result === "Victory"
    ? `You brought home ${s.score} points in eight rounds.`
    : active(s) === 0
      ? "All tokens were lost. Leave an open path home before harvesting."
      : `You finished with ${s.score} of ${target} points.`;
export function view(s, m, d) {
  const place = s.phase === "Placement",
    extract = s.phase === "Extract",
    home = s.home;
  const ids = [0, 1, 2, 3].filter(
    (i) => s.tokens[i] >= 0 && !s.acted.includes(i),
  );
  const current = extract ? s.acted[0] : (d.token ?? ids[0]);
  const available = m.filter((a) => a[1] === token(current));
  const stop = m.find((a) => a[0] === "Finish placement");
  const harvest = m.find((a) => a[0] === "Harvest");
  const nodePlans = {};
  let action,
    title,
    prompt,
    controls = "",
    missing = "Tap an open node",
    verb,
    highlight;
  if (place) {
    title = deep ? "Move a token" : "Place a token";
    const move = (a) => a[0].startsWith("Deploy");
    const idle = available.find((a) => !move(a));
    for (const a of available.filter(move))
      nodePlans[a[2]] = { token: current, node: a[2] };
    const onBoard = s.tokens[current] !== home;
    prompt = deep
      ? "Pick a token, then move one edge. Staying outside draws a blocker."
      : relay
        ? "Tap a node. Zero-point junctions keep routes open. Each placement draws a blocker."
        : "Tap any open node. A blocker follows each placement. You can stop after one token.";
    controls =
      caption(
        deep ? "Choose token" : "This round",
        s.acted.length + " / " + active(s) + " acted",
      ) +
      row(
        ...s.tokens.map((n, i) => {
          const text = n < 0 ? "Lost" : n === home ? "Home" : "N" + n;
          return pick(
            option(
              `${s.acted.includes(i) ? icon("check") : icon("circle-dot")} ${i + 1}`,
              text,
            ),
            ids.includes(i) && (deep || i === current) ? { token: i } : null,
            i === current && !d.finish,
            "pawn",
            token(i) + " " + text,
          );
        }),
      );
    action = d.finish
      ? stop
      : d.idle
        ? idle
        : available.find((a) => move(a) && a[2] === d.node);
    highlight = d.node;
    if (idle)
      controls += row(
        pick(
          option(
            idle[0] + " with " + token(current),
            onBoard ? "Draw one blocker" : "No blocker drawn",
            onBoard ? "pause" : "skip-forward",
          ),
          { token: current, idle: true },
          d.idle,
        ),
      );
    if (stop)
      controls += row(
        pick(
          option("Finish placement", "Check routes before harvest", "flag"),
          { finish: true },
          d.finish,
        ),
      );
    verb = d.finish
      ? "Check return paths"
      : d.idle
        ? idle[0] + " with " + token(current)
        : (onBoard ? "Move to " : "Place on ") + d.node;
  } else if (extract) {
    title = "Hold or extract";
    const label = token(current),
      n = s.tokens[current];
    prompt = `${label} already scored ${s.yields[n]} at N${n}. Choose its starting point for the next round.`;
    action = m.find((a) => a[0] === d.choice);
    highlight = "N" + n;
    controls =
      caption(label, "N" + n) +
      row(
        pick(
          option("Hold", "Stay at N" + n, "anchor"),
          { choice: "Hold" },
          d.choice === "Hold",
        ),
        pick(
          option("Extract", "Return home", "house"),
          { choice: "Extract" },
          d.choice === "Extract",
        ),
      ) +
      caption(
        "Persistent blocker",
        s.blockers.length ? "N" + Math.min(...s.blockers) : "None",
      );
    missing = "Choose hold or extract";
    verb = d.choice + " " + label;
  } else {
    const shifts = m.filter((a) => a[0] === "Shift anchor"),
      rescues = m.filter((a) => a[0] === "Sacrifice");
    title = "Return paths";
    prompt = shifts.length
      ? "Move home to a token for one charge, or harvest now."
      : rescues.length
        ? "Give up a cut-off token to clear an adjacent blocker, or harvest now."
        : "Connected tokens score. Any token without a route home is lost.";
    controls =
      caption("Connected yield", "+" + income(s) + " points") +
      row(
        pick(
          option(
            "Harvest",
            unsafe(s).length
              ? unsafe(s).length +
                  (unsafe(s).length === 1 ? " token" : " tokens") +
                  " at risk"
              : "All routes safe",
            "coins",
          ),
          {},
          !d.node,
        ),
      );
    if (shifts.length) {
      controls +=
        caption("Shift anchor", "Costs 1 charge") +
        row(
          ...shifts.map((a) => {
            nodePlans[a[1]] = { node: a[1] };
            return pick(a[1], nodePlans[a[1]], a[1] === d.node);
          }),
        );
    }
    if (rescues.length) {
      controls +=
        caption("Sacrifice → clear", "Costs 1 token") +
        row(
          ...rescues.map((a) => {
            const node = a[1],
              breach = a[2];
            nodePlans[node] = { node, breach };
            if (node === d.node) nodePlans[breach.slice(7)] = { node, breach };
            return pick(
              node + " → " + breach.slice(7),
              { node, breach },
              node === d.node && breach === d.breach,
            );
          }),
        );
    }
    action = d.node
      ? m.find((a) => a[1] === d.node && a[2] === d.breach)
      : harvest;
    highlight = d.node;
    verb = d.node
      ? relay
        ? "Sacrifice " + d.node
        : "Shift to " + d.node
      : "Harvest points";
  }
  const projected =
    action && !["Harvest", "Hold", "Extract"].includes(action[0])
      ? simulateAction(s, action)
      : s;
  const connected = paths(projected);
  const grid = map((i) => {
    const key = "N" + i,
      blocked = projected.blockers.includes(i),
      anchor = i === projected.home;
    const player = projected.tokens.findIndex(
        (n, j) => n === i && deployed(projected, j),
      ),
      occupied = player >= 0 && !anchor;
    const cut = !connected.includes(i),
      incoming = blocked && !s.blockers.includes(i),
      cleared = !blocked && s.blockers.includes(i);
    const focus =
      highlight === key ||
      (deep && place && s.tokens[current] === i && !anchor);
    const number = projected.yields[i];
    const mark = anchor
      ? icon("house")
      : blocked
        ? icon("x")
        : occupied
          ? `<span>${icon("circle-dot")}${player + 1}</span>`
          : "+" + number;
    const text = anchor ? "Home" : incoming ? "At " + key : key;
    return {
      body: `<small>${text}</small><b>${mark}</b>`,
      label: `${key}, ${anchor ? "home" : blocked ? (incoming ? "incoming blocker" : "blocker") : (occupied ? token(player) + ", " : "") + number + " points"}${cut ? ", disconnected" : ""}`,
      active: focus,
      plan: nodePlans[key],
      style: `${anchor ? "home" : blocked ? "blocked" : occupied ? "token" : nodePlans[key] ? "open" : "idle"} ${cut && !blocked ? "disconnected" : ""} ${incoming ? "incoming" : ""}`,
      badge: occupied
        ? cut
          ? "!"
          : "+" + number
        : cleared
          ? "✓"
          : anchor && shifting && projected.shifted
            ? "+" + number
            : "",
    };
  }, connected);
  const routes = unsafe(projected);
  const legend = `<div class="legend">${icon("house")} Home · ${icon("circle-dot")} Token · ${icon("x")} Blocker · + Yield</div>`;
  const info = extract
    ? `<div class="intent">${icon("check")} Points collected <b>${s.acted.length} decision${s.acted.length === 1 ? "" : "s"} left</b></div>`
    : `<div class="intent ${routes.length ? "red" : ""}">${icon("route")} ${routes.length ? "Cut off · " + nodeList(routes) : "Open paths home"} <b>+${income(projected)} connected</b></div>`;
  return {
    board: info + grid + legend,
    controls,
    title,
    prompt,
    action,
    verb,
    missing,
  };
}
export function describe(s, a, n) {
  const gain = n.score - s.score,
    loss = active(s) - active(n),
    added = n.blockers.filter((i) => !s.blockers.includes(i));
  const risks = unsafe(n),
    details = [];
  let summary;
  if (a[0] === "Harvest") {
    summary = `+${gain} points · ${loss ? loss + " lost" : "No tokens lost"}`;
    details.push("Score · " + s.score + " → " + n.score);
  } else if (a[0] === "Sacrifice") {
    summary = `Lose one token · +${income(n)} connected`;
    details.push("Remove blocker at " + a[2].slice(7));
  } else if (a[0] === "Shift anchor") {
    summary = `Home to ${a[1]} · +${income(n)} connected`;
    details.push(n.shifts + " shifts left");
  } else if (["Hold", "Extract"].includes(a[0])) {
    summary = a[1] + (a[0] === "Hold" ? " stays in place" : " goes home");
  } else {
    summary =
      (added.length
        ? "Blocker at " + nodeList(added)
        : a[0] === "Finish placement"
          ? "Stop placing"
          : "No new blocker") +
      " · " +
      (risks.length ? risks.length + " at risk" : "Safe routes");
  }
  if (loss)
    details.push(
      "Lost · " +
        s.tokens
          .flatMap((v, i) => (v >= 0 && n.tokens[i] < 0 ? [token(i)] : []))
          .join(", "),
    );
  if (risks.length) details.push("Disconnected · " + nodeList(risks));
  if (deep && n.blockers.length)
    details.push(
      "Persists if the round ends now · N" + Math.min(...n.blockers),
    );
  details.push(n.result || "Next phase · " + n.phase);
  return { summary, details, danger: loss > 0 || risks.length > 0 };
}
