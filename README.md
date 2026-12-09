# pinball-game-entry

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/zefrinr/pinball-game-entry/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/zefrinr/pinball-game-entry/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**Neon Nova Pinball** — an original neon-space pinball table built for make.fun's "Make the best pinball game" bounty. Three pop bumpers, a glowing orbit ramp, N-O-V-A rollover lanes that raise your multiplier, a standup target bank that opens multiball, slingshots, a skill-shot plunger, ball save, drain bonus, and a high score that persists between games. All art is drawn in code and all sounds are synthesized with WebAudio — no copied assets, no network requests.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## Controls

- **Z** / **Left Shift** — left flipper (or click the left half of the table)
- **/** / **Right Shift** — right flipper (or click the right half)
- Hold **Space** / **Down** to charge the plunger, release to launch — the green band on the power gauge is the skill-shot window
- **Enter** — start / restart
- **M** — mute

## How it plays

Launch the ball up the plunger lane and around the orbit ramp. Bumpers build combos, rollovers light N-O-V-A (a full set raises the multiplier up to x5), and lighting all three standup targets opens two-ball multiball. Drain pays a bonus from whatever is still lit. Three balls per game; the first 8 seconds after each launch are ball-save.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zefrinr&utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
