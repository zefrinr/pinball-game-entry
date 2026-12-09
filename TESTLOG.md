# TESTLOG — Neon Nova Pinball playtests

Real playtest runs in Playwright Chromium against `node serve.ts`. Each run
records what was tested, what was observed, and what changed because of it.

## Run 1 — first boot and first ball (2026-12-08 ~23:15 WIB)

Tested: title screen, Enter to start, Space charge + release to launch, ball
flight, flipper keys, forced drain, restart. No page errors (two 404s were
the browser asking for /favicon.ico).

Observed:
- Title screen renders; Enter starts the game; the ball waits in the plunger
  lane at (438, 691) as designed.
- Launch failure: the ball rose only to y=216, wedged between the divider top
  (420,190) and the top arc, sat there nearly still (vx=2, vy=78), then fell
  back down the lane. It never reached the orbit sensor; score stayed 0.
- Lane leak: the falling ball tunneled through the plunger floor (falling
  ~1194 px/s, moving ~20 px per physics substep — more than the 18 px needed
  to jump the floor segment) and ended up on the right diagonal at (302,755),
  then drained. Ball save correctly returned it to the lane.
- Flipper keys could not be tested with a live ball because the ball never
  stayed in play. The drain/game-over path was not verified either: both
  forced drains landed inside the 8 s ball-save window, so the ball was saved
  instead of lost.

Fixed after this run:
- Launch deflector added at the lane top (420,210)-(450,240): the ball racing
  up the lane is steered left into the orbit lane instead of bouncing straight
  back; the divider now ends at (420,210) so the pinch corner is gone.
- Top arc restitution raised to 0.55 and the orbit rail to 0.5, so a launched
  ball keeps its speed as it curves around the orbit.
- Physics now runs at fixed 1/240 s substeps (was 2 per frame): at the
  1700 px/s speed cap the ball moves at most ~7 px a substep and cannot
  tunnel through a thin wall.
- Added `<link rel="icon" href="data:,">` so the browser stops 404ing for a
  favicon.

## Run 2 — orbit, scoring, multiball, drain, restart (2026-12-08 ~23:30 WIB)

Tested: fixed-power launches, live-ball play with auto-flipping, forced
drain, restart. No console or page errors.

Observed:
- Launch 0.92 completes the orbit (minY 124) and pays SKILL SHOT +2500, then
  ORBIT; score reached 9250 in the first 3 s. Launch 1.0 pays the orbit
  (+1000) but no skill shot, as designed — the 0.88-0.97 band is the skill.
- Multiball works: lighting all three standup targets opens a second ball
  (two balls live at once, +5000). It fired twice in one session.
- Play phase peaked at 9300; the ball drained and ball-save returned it to
  the lane. Drain with 1 ball left (after the save window) ends the game at
  17050; Enter restarts with 3 balls and score 0.
- Flipper retest (ball rested on the flipper, then fired): left flipper
  launches the ball at vy=-1502, right at vy=-1530 — both snap hard.
- Rollover retest: each N-O-V-A lane pays +500; the fourth pays +1500
  (500 + 1000 set bonus) and the multiplier rises to x2.
- Screenshot review: the table reads well (neon walls, bumpers, NOVA lanes,
  targets, slingshots, flippers, HUD, messages). One flaw: the POWER gauge
  label was clipped at the canvas's right edge.

Fixed after this run:
- POWER gauge moved from x=463 to x=458 and its label shrunk to 9 px so it
  fits inside the table.

## Run 3 — final screenshots and dossier (2026-12-08 ~23:40 WIB)

Tested: title and game-over overlays after the text fixes; the dossier
build (`MAKEFUN_OUTPUT_DIR=out node main.ts`); the gate's file rules
(no network references, size caps, screenshot dimensions).

Observed:
- Title screen: all instruction lines now fit inside the table; game-over
  screen is clean (no ghost bonus message, no plunger gauge).
- Final screenshots: 1-cover (multiball, score 12100, two balls, lit
  targets), 2-title, 3-skillshot (skill shot +2500, ball in the orbit lane
  with trail), 4-gameover (final score 9250, new high score).
- Dossier build: `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0, writes
  out/dossier.json (933,643 bytes, under the 1.5 MiB cap, schema
  makefun/dossier/v1, cover 0, 10 source files / 46,414 bytes). A second run
  to another directory produced byte-identical dossier.json.
- No `http:`/`https:` references under game/; game/index.html is 952 bytes;
  game/ totals 46,414 bytes in 10 files; no symlinks.
- Screenshots: 4 PNGs, 128,000-200,800 bytes each, all 560x980 (long side
  980 ≤ 1280, short side 560 ≥ 480).

## Verification checklist (run 3)

- [x] `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0 and writes out/dossier.json with no refusals
- [x] No `http:`/`https:` references under game/ (data: URIs only)
- [x] game/index.html under 1 MiB; game/ total under 48 MiB
- [x] 4 screenshots, each ≤ 256 KiB, long side ≤ 1280 px, short side ≥ 480 px
