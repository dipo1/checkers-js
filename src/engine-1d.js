/**
 * The naive approach: the board is one flat list of tiles numbered 1 to 64, the way a beginner numbers the cells of
 * a table. A diagonal step is adding or taking away 7 or 9. The catch is that 8 + 9 is 17, which is a real tile on
 * the wrong side of the board, so the tiles along each edge have to be listed and checked by hand.
 */
import {DARK, DARK_KING, DARK_MAN, DRAW_LIMIT, EMPTY, LIGHT, LIGHT_KING, LIGHT_MAN, opponentOf} from './constants.js';

const LEFT_TILES = [1, 9, 17, 25, 33, 41, 49, 57];
const RIGHT_TILES = [8, 16, 24, 32, 40, 48, 56, 64];
const LEFT_2_TILES = [1, 2, 9, 10, 17, 18, 25, 26, 33, 34, 41, 42, 49, 50, 57, 58];
const RIGHT_2_TILES = [7, 8, 15, 16, 23, 24, 31, 32, 39, 40, 47, 48, 55, 56, 63, 64];
const DARK_START_TILES = [2, 4, 6, 8, 9, 11, 13, 15, 18, 20, 22, 24];
const LIGHT_START_TILES = [41, 43, 45, 47, 50, 52, 54, 56, 57, 59, 61, 63];
const DARK_CROWN_TILES = [57, 58, 59, 60, 61, 62, 63, 64];
const LIGHT_CROWN_TILES = [1, 2, 3, 4, 5, 6, 7, 8];

export class Engine1D {
    static label = '1D';

    constructor() {
        this.reset();
    }

    reset() {
        // Tile 0 does not exist. It is there so that the numbers match the tiles.
        this.tiles = new Array(65).fill(EMPTY);
        DARK_START_TILES.forEach((tile) => {
            this.tiles[tile] = DARK_MAN;
        });
        LIGHT_START_TILES.forEach((tile) => {
            this.tiles[tile] = LIGHT_MAN;
        });
        this.turn = DARK;
        this.quietMoves = 0;
    }

    /** Pieces by square, 0 to 63 from the top left. */
    getBoard() {
        return this.tiles.slice(1);
    }

    load(board, turn, quietMoves = 0) {
        this.tiles = [EMPTY, ...board];
        this.turn = turn;
        this.quietMoves = quietMoves;
    }

    clone() {
        const copy = Object.create(Engine1D.prototype);
        copy.tiles = this.tiles.slice();
        copy.turn = this.turn;
        copy.quietMoves = this.quietMoves;
        return copy;
    }

    isOwn(piece) {
        return this.turn === DARK ? piece > 0 : piece < 0;
    }

    isOpponent(piece) {
        return this.turn === DARK ? piece < 0 : piece > 0;
    }

    /** Captures are mandatory. */
    getMoves() {
        const captures = [];
        for (let tile = 1; tile <= 64; tile++) {
            if (this.isOwn(this.tiles[tile])) {
                this.findCaptures(tile, this.tiles[tile], [tile], [], captures);
            }
        }
        if (captures.length > 0) {
            return captures;
        }
        const moves = [];
        for (let tile = 1; tile <= 64; tile++) {
            if (this.isOwn(this.tiles[tile])) {
                this.findSteps(tile, this.tiles[tile], moves);
            }
        }
        return moves;
    }

    findSteps(tile, piece, moves) {
        const goesDown = piece !== LIGHT_MAN;
        const goesUp = piece !== DARK_MAN;
        if (goesUp && !LEFT_TILES.includes(tile) && tile - 9 >= 1 && this.tiles[tile - 9] === EMPTY) {
            moves.push(toMove([tile, tile - 9], []));
        }
        if (goesUp && !RIGHT_TILES.includes(tile) && tile - 7 >= 1 && this.tiles[tile - 7] === EMPTY) {
            moves.push(toMove([tile, tile - 7], []));
        }
        if (goesDown && !LEFT_TILES.includes(tile) && tile + 7 <= 64 && this.tiles[tile + 7] === EMPTY) {
            moves.push(toMove([tile, tile + 7], []));
        }
        if (goesDown && !RIGHT_TILES.includes(tile) && tile + 9 <= 64 && this.tiles[tile + 9] === EMPTY) {
            moves.push(toMove([tile, tile + 9], []));
        }
    }

    findCaptures(tile, piece, path, captured, moves) {
        const goesDown = piece !== LIGHT_MAN;
        const goesUp = piece !== DARK_MAN;
        const jumps = [];
        if (goesUp && !LEFT_2_TILES.includes(tile) && tile - 18 >= 1) {
            jumps.push([tile - 9, tile - 18]);
        }
        if (goesUp && !RIGHT_2_TILES.includes(tile) && tile - 14 >= 1) {
            jumps.push([tile - 7, tile - 14]);
        }
        if (goesDown && !LEFT_2_TILES.includes(tile) && tile + 14 <= 64) {
            jumps.push([tile + 7, tile + 14]);
        }
        if (goesDown && !RIGHT_2_TILES.includes(tile) && tile + 18 <= 64) {
            jumps.push([tile + 9, tile + 18]);
        }
        let isEnd = true;
        jumps.forEach(([over, landing]) => {
            // A king may come back to the tile it started from.
            const isFree = this.tiles[landing] === EMPTY || landing === path[0];
            if (isFree && this.isOpponent(this.tiles[over]) && !captured.includes(over)) {
                isEnd = false;
                this.findCaptures(landing, piece, [...path, landing], [...captured, over], moves);
            }
        });
        if (isEnd && captured.length > 0) {
            moves.push(toMove(path, captured));
        }
    }

    play(move) {
        const from = move.path[0] + 1;
        const to = move.path[move.path.length - 1] + 1;
        const piece = this.tiles[from];
        this.tiles[from] = EMPTY;
        move.captures.forEach((square) => {
            this.tiles[square + 1] = EMPTY;
        });
        this.tiles[to] = piece;
        if (piece === DARK_MAN && DARK_CROWN_TILES.includes(to)) {
            this.tiles[to] = DARK_KING;
        } else if (piece === LIGHT_MAN && LIGHT_CROWN_TILES.includes(to)) {
            this.tiles[to] = LIGHT_KING;
        }
        const isQuiet = move.captures.length === 0 && (piece === DARK_KING || piece === LIGHT_KING);
        this.quietMoves = isQuiet ? this.quietMoves + 1 : 0;
        this.turn = opponentOf(this.turn);
    }

    /** `null` while the game goes on. A side with no move left loses. */
    getResult() {
        if (this.getMoves().length === 0) {
            return this.turn === DARK ? LIGHT : DARK;
        }
        return this.quietMoves >= DRAW_LIMIT ? 'draw' : null;
    }
}

/** Moves speak of squares 0 to 63, so that both engines can be swapped for one another. */
function toMove(path, captured) {
    return {path: path.map((tile) => tile - 1), captures: captured.map((tile) => tile - 1)};
}
