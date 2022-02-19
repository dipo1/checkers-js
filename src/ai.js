import {DARK, DRAW_LIMIT} from './constants.js';

const WIN = 10000;

/** Positive is good for dark. Kings count for more, and so do men that are close to being crowned. */
function evaluate(engine) {
    let score = 0;
    engine.getBoard().forEach((piece, square) => {
        if (piece === 0) {
            return;
        }
        const row = Math.floor(square / 8);
        const column = square % 8;
        const isCentral = column > 1 && column < 6 && row > 1 && row < 6;
        const advance = piece > 0 ? row : 7 - row;
        const value = Math.abs(piece) === 2 ? 175 : 100 + advance * 3;
        score += Math.sign(piece) * (value + (isCentral ? 4 : 0));
    });
    return score;
}

/** Negamax with alpha-beta pruning. The score is for the side to move. */
function search(engine, depth, alpha, beta) {
    const moves = engine.getMoves();
    if (moves.length === 0) {
        // The sooner the loss, the deeper the depth that is left, and the worse it is.
        return -WIN - depth;
    }
    if (engine.quietMoves >= DRAW_LIMIT) {
        return 0;
    }
    // Never stop in the middle of an exchange.
    if (depth <= 0 && moves[0].captures.length === 0) {
        return engine.turn === DARK ? evaluate(engine) : -evaluate(engine);
    }
    let best = -Infinity;
    for (const move of moves) {
        const next = engine.clone();
        next.play(move);
        best = Math.max(best, -search(next, depth - 1, -beta, -alpha));
        alpha = Math.max(alpha, best);
        if (alpha >= beta) {
            break;
        }
    }
    return best;
}

/** The best move for the side to move, picked at random among equals. It works with either engine. */
export function chooseMove(engine, depth = 4, random = Math.random) {
    const moves = engine.getMoves();
    if (moves.length < 2) {
        return moves[0] ?? null;
    }
    let best = -Infinity;
    let choices = [];
    for (const move of moves) {
        const next = engine.clone();
        next.play(move);
        // One below the best, so that an equal move gets its exact score and not only a bound.
        const score = -search(next, depth - 1, -Infinity, -(best - 1));
        if (score > best) {
            best = score;
            choices = [move];
        } else if (score === best) {
            choices.push(move);
        }
    }
    return choices[Math.floor(random() * choices.length)];
}
