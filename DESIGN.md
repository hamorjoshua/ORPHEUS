# 10 · Hold or Extract (Multi-Round Deep Dive): design notes

Living brainstorm doc.

## Pitch
Dive tokens deeper into a 10-node graph one edge per round. Each move draws a blocker. After harvesting, each token either extracts home safely or holds its position to push deeper next round.

## Core loop
- Each token acts once: deploy to ring 1, move one edge, stay, or skip. Every action outside home draws a blocker.
- Tokens cut off from home are lost. Connected tokens harvest, then choose Hold or Extract.
- One blocker (the lowest-numbered) persists into the next round.
- Win: 32 points in 8 rounds (yields 1 / 3 / 6 by depth).

## What's interesting
- **Hold vs. extract** is a classic, very readable push-your-luck choice, and it carries across rounds.
- Depth matters: outer nodes pay 6 but are slow to reach and easy to cut off.
- Best difficulty curve in the series: random play 7%, simple look-ahead 95%. Thinking pays off.

## Direction: abstract
Keep ORPHEUS abstract, as one of a few abstract games alongside the themed ones (HERMES, ARCHIMEDES, CASTOR).

Why it works without a theme:
- The rules are visual. "Is this token still connected to home?" can be seen on the board without explanation.
- Hold or extract is universal push-your-luck and needs no fiction.
- The depth rings (1 / 3 / 6) are the progression.

What it needs instead of theme:
- **One consistent visual language** that carries the danger. For example: home as a source of light, tokens as lights, the path home as a lit line, blockers as dark stones, deeper rings dimmer. A token whose line goes dark is lost.
- **Moments that feel good**, supplied by animation since there's no story: the line home snapping when a blocker lands, a token pulsing as it banks points, the carried-over blocker settling into place.
- **A clean board**: every mark has to earn its place.

MÖBIUS shows the approach: no real theme, but its paper look gives it a strong identity. ORPHEUS can do the same with a different look.

## What isn't working yet
- The blocker deck is the only source of tension. Its priorities are fixed, so it's learnable.
- Skipping draws no blocker, so a passive line might be safer than it should be.

## Ideas
- Absorb the best bits of 08/09: one anchor shift per run (08), sacrifice-to-breach (09).
- Treasure that only appears at depth, or a relic per run, for variety.
- Make blockers visible one draw ahead.

## Series-wide note
The UI always starts from seed 1 (`initRun()` / `initRun(1)` in `src/ui.js`), so every run is the same, even where the rules call for a shuffle. Fix this before judging replay value.
