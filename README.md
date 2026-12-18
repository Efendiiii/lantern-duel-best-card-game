# LANTERN DUEL — The Wickkeeper's Hand

[![Make the best card game](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![Rank](https://make.fun/badge/best-card-game-20261218-0000/Efendiiii/lantern-duel-best-card-game/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![Reward](https://make.fun/badge/best-card-game-20261218-0000/Efendiiii/lantern-duel-best-card-game/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

A complete, original card duel that plays offline in a desktop browser.
Two lighthouse keepers duel across a harbour table: snuff out Mara the Dusk
Keeper's light before she snuffs yours.

Built for the make.fun competition
[best-card-game-20261218-0000](https://make.fun/bounty/best-card-game-20261218-0000).

## How to play

Open `game/index.html` in Chrome — no server, no network, no build step.

- **Goal:** reduce Mara's LIGHT (90) to 0 before your own (20) goes out.
  She is a boss: a greedy-bot sweep wins about 88% in ~8 turns, so intent
  reading and combo timing decide the rest.
- **Oil** is energy: 3 per turn, cards cost oil (the blue orb on each card).
  You draw two cards a turn — hoarding a combo pair costs tempo.
- **Intent:** Mara telegraphs her next move above her lantern — attack, glass
  ward, rekindle, or charge. Every hand is a decision: race her, shield up,
  heal, or burn a card for +1 oil.
- **Suits** differ by colour *and* shape: Flame (orange triangle, strike),
  Oil (blue drop, fuel & kindle), Wick (green braid, heal & draw),
  Glass (purple diamond, shield & reflect).
- **Combos:** select two paired suits to play both at a discount with a bonus —
  Flame+Oil = WILDFIRE, Glass+Wick = LAMPGLASS, Flame+Glass = PRISM BURN,
  Oil+Wick = SLOW BURN. Combo-ready cards carry a badge.
- **Burn:** discard a selected card for +1 oil when the hand runs dry.
- **Shield** absorbs damage and fades at the start of your turn.
  **Kindle** makes your next Flame hit harder.
- Mouse or keys 1-5 / Enter / B / Space. WebAudio synth sound, mutable.

## Structure

- `game/index.html` — title screen, duel table, win and loss screens
- `game/css/table.css` — table, keepers, intent bubble, HUD, overlays
- `game/css/cards.css` — card faces, suit colours/shapes, hand fan
- `game/js/deck.js` — suits, 12 card types, combos, seeded deck
- `game/js/state.js` — rules: turns, damage, shield, combos, burn
- `game/js/ai.js` — Mara's telegraphed intent and how she acts on it
- `game/js/render.js` — DOM rendering, damage floaters, victory sparks
- `game/js/audio.js` — tiny WebAudio synth (no audio files)
- `game/js/main.js` — input wiring, turn flow, self-test (`?test=1`)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
  (copied from the competition kit unchanged)

## Verify

- Open `game/index.html?test=1` — mechanics tests plus a 300-game greedy-bot
  balance sweep, results on screen.
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` — dossier check.

MIT licensed. All names, art (inline SVG/CSS), sounds and rules are original.
