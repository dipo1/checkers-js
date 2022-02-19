import {DARK} from './constants.js';

/** Track move history and selection. */
export class Game {
    constructor(Engine) {
        this.engine = new Engine();
        this.history = [];
        this.lastMove = null;
        this.selected = null;
    }

    /** Carry the position over to another engine. */
    switchEngine(Engine) {
        const engine = new Engine();
        engine.load(this.engine.getBoard(), this.engine.turn, this.engine.quietMoves);
        this.engine = engine;
    }

    select(square) {
        this.selected = this.engine.getMoves().some((move) => move.path[0] === square) ? square : null;
    }

    getSelectedMoves() {
        return this.engine.getMoves().filter((move) => move.path[0] === this.selected);
    }

    play(move) {
        const {turn, quietMoves} = this.engine;
        this.history.push({board: this.engine.getBoard(), turn, quietMoves, lastMove: this.lastMove});
        this.engine.play(move);
        this.lastMove = move;
        this.selected = null;
    }

    /** Undo to the previous human turn. */
    undo(isAgainstComputer) {
        do {
            const previous = this.history.pop();
            if (!previous) {
                return;
            }
            this.engine.load(previous.board, previous.turn, previous.quietMoves);
            this.lastMove = previous.lastMove;
        } while (isAgainstComputer && this.engine.turn !== DARK && this.history.length > 0);
        this.selected = null;
    }
}
