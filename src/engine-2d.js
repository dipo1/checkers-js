/**
 * The same game on rows and columns. A diagonal step changes both by one, and one bounds check replaces every edge
 * list: leaving the board gives a row or a column that does not exist.
 */
import {DARK, DARK_KING, DARK_MAN, DRAW_LIMIT, EMPTY, LIGHT, LIGHT_KING, LIGHT_MAN, opponentOf} from './constants.js';

const SIZE = 8;
const DOWN = [[1, -1], [1, 1]];
const UP = [[-1, -1], [-1, 1]];
const DIRECTIONS = {
    [DARK_MAN]: DOWN,
    [LIGHT_MAN]: UP,
    [DARK_KING]: [...UP, ...DOWN],
    [LIGHT_KING]: [...UP, ...DOWN]
};

export class Engine2D {
    static label = '2D';

    constructor() {
        this.reset();
    }

    reset() {
        this.rows = Array.from({length: SIZE}, (_, row) => Array.from({length: SIZE}, (_, column) => {
            if ((row + column) % 2 === 0) {
                return EMPTY;
            }
            if (row < 3) {
                return DARK_MAN;
            }
            return row > 4 ? LIGHT_MAN : EMPTY;
        }));
        this.turn = DARK;
        this.quietMoves = 0;
    }

    /** Pieces by square, 0 to 63 from the top left. */
    getBoard() {
        return this.rows.flat();
    }

    load(board, turn, quietMoves = 0) {
        this.rows = Array.from({length: SIZE}, (_, row) => board.slice(row * SIZE, (row + 1) * SIZE));
        this.turn = turn;
        this.quietMoves = quietMoves;
    }

    clone() {
        const copy = Object.create(Engine2D.prototype);
        copy.rows = this.rows.map((row) => row.slice());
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
        const steps = [];
        for (let row = 0; row < SIZE; row++) {
            for (let column = 0; column < SIZE; column++) {
                const piece = this.rows[row][column];
                if (!this.isOwn(piece)) {
                    continue;
                }
                this.findCaptures(row, column, piece, [toSquare(row, column)], [], captures);
                if (captures.length === 0) {
                    this.findSteps(row, column, piece, steps);
                }
            }
        }
        return captures.length > 0 ? captures : steps;
    }

    findSteps(row, column, piece, moves) {
        for (const [rowStep, columnStep] of DIRECTIONS[piece]) {
            const toRow = row + rowStep;
            const toColumn = column + columnStep;
            if (isOnBoard(toRow, toColumn) && this.rows[toRow][toColumn] === EMPTY) {
                moves.push({path: [toSquare(row, column), toSquare(toRow, toColumn)], captures: []});
            }
        }
    }

    findCaptures(row, column, piece, path, captured, moves) {
        let isEnd = true;
        for (const [rowStep, columnStep] of DIRECTIONS[piece]) {
            const toRow = row + 2 * rowStep;
            const toColumn = column + 2 * columnStep;
            if (!isOnBoard(toRow, toColumn) || !this.isOpponent(this.rows[row + rowStep][column + columnStep])) {
                continue;
            }
            const landing = toSquare(toRow, toColumn);
            const over = toSquare(row + rowStep, column + columnStep);
            // A king may come back to the square it started from.
            const isFree = this.rows[toRow][toColumn] === EMPTY || landing === path[0];
            if (isFree && !captured.includes(over)) {
                isEnd = false;
                this.findCaptures(toRow, toColumn, piece, [...path, landing], [...captured, over], moves);
            }
        }
        if (isEnd && captured.length > 0) {
            moves.push({path, captures: captured});
        }
    }

    play(move) {
        const [fromRow, fromColumn] = toPosition(move.path[0]);
        const [toRow, toColumn] = toPosition(move.path[move.path.length - 1]);
        const piece = this.rows[fromRow][fromColumn];
        this.rows[fromRow][fromColumn] = EMPTY;
        for (const square of move.captures) {
            const [row, column] = toPosition(square);
            this.rows[row][column] = EMPTY;
        }
        const isCrowned = (piece === DARK_MAN && toRow === SIZE - 1) || (piece === LIGHT_MAN && toRow === 0);
        this.rows[toRow][toColumn] = isCrowned ? piece * 2 : piece;
        const isQuiet = move.captures.length === 0 && Math.abs(piece) === 2;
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

function isOnBoard(row, column) {
    return row >= 0 && row < SIZE && column >= 0 && column < SIZE;
}

function toSquare(row, column) {
    return row * SIZE + column;
}

function toPosition(square) {
    return [Math.floor(square / SIZE), square % SIZE];
}
