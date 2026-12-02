[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jhonrudi12/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jhonrudi12/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Letterbloom — a word garden

Grow words in a living garden — harvest them before the sun sets.

## The twist

Most word games hand you a dead grid. Letterbloom's garden is **alive**: every word you
harvest makes its letters fall away, and fresh letters sprout from the top, so the board
never sits still. Two more systems grow out of that:

- **Bloom letter** — each round one letter blooms (pink tile). Any word holding it scores x2.
- **Cross-pollination** — a word that shares a letter with your last word, played within
  12 seconds, scores x2 more. Chain them and a word can score x4.

## Rules

1. Drag across touching letters (up, down, sideways, diagonal — no reusing a tile) to spell
   a word of 3 or more letters. Clicking letters one by one works too.
2. Release the mouse — or press Enter — to harvest the word. It must be a real word in the
   garden dictionary; anything else shakes off with an explanation.
3. Harvested letters vanish, the letters above fall down, and new letters sprout.
4. Each round has a target: harvest 4 words (round 1), 6 (round 2), then 8 (round 3)
   before the sun timer runs out. Clear all three rounds to bring the garden into full bloom.
5. Score: 10 points per letter, +30 for words of 6+ letters, x2 for bloom words, x2 for
   cross-pollination.

## Controls

- Mouse / touch: drag across letters, release to harvest
- Enter / Space: harvest the traced word (Space also starts the game)
- Backspace: clear the traced word
- H: hint — highlights a word hiding in the garden
- P / Esc: pause — M: mute the sounds

## Run it

No install, no network. Serve `game/` with any static server and open `index.html`
in desktop Chrome, e.g.:

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots (`?shot=start|play|end&seed=1`) stage real play through the game's own rules.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
