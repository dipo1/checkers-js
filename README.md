# checkers-js

Checkers in plain JavaScript on an HTML `<table>`, with two interchangeable engines: the naive one-dimensional board I started out with, and a two-dimensional one to compare it with. No dependencies and no build step.

**Play it:** https://dipo1.github.io/checkers-js/

- English draughts: compulsory captures, multiple jumps, kings, draws
- Play against another person or the computer (minimax with alpha-beta pruning)
- Switch between the engines in the middle of a game, and see what each one calls every square
- Race the engines against each other in the browser

## Why two engines

One of my first JavaScript projects, about 15 years ago, was a chess game on a `<table>`. Its cells were numbered 1 to 64, and everything followed from that number. [chess-js](https://github.com/dipo1/chess-js) rebuilds that one. This 2026 rebuild goes back to that idea and puts it next to the usual approach.

| | [1D](src/engine-1d.js) | [2D](src/engine-2d.js) |
|---|---|---|
| Board | One list of tiles, 1 to 64 | Eight rows of eight columns |
| Diagonal step | `tile +/- 7` or `tile +/- 9` | `row +/- 1, column +/- 1` |
| Capture lands on | `tile +/- 14` or `tile +/- 18` | `row +/- 2, column +/- 2` |
| Staying on the board | Four hand-written lists of edge tiles | One bounds check |
| Copying the board | One `slice()` | Eight |

The trap in the 1D board is that numbers run on from one row to the next. From tile 24, on the right edge, `24 + 9` is 33: a real tile, but on the left edge two rows down. The first list of edge tiles stops steps from wrapping, and captures need a second, because they travel two columns.

The 2D board does not have the problem, so the rules read like the rules. That is the real difference. In speed there is little between them:

```
$ npm run benchmark
1D: 415,675 positions per second
2D: 379,942 positions per second
```

That was one run on Node 26. The order can change with the machine and the JavaScript engine.

## Run

Requires Node 20 or later.

```bash
npm start            # http://localhost:8090, or set PORT
npm test
npm run benchmark
```

Any static server will do, since browsers do not load modules from `file://`.

## How it fits together

| File | |
|---|---|
| `src/engine-1d.js`, `src/engine-2d.js` | The rules. Both have the same methods, and speak of squares 0 to 63 to the outside |
| `src/ai.js` | Chooses a move with either engine |
| `src/game.js` | One game: selection, history and undo |
| `src/board.js` | Draws a game on the table |
| `src/main.js` | Connects the page to all of that |

The tests check both engines against the published number of positions for English draughts at each depth, then play 100 random games on both at once and compare them after every move.

## License

[MIT](LICENSE)
