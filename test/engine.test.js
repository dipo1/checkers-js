import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseMove} from '../src/ai.js';
import {DARK, DARK_KING, DARK_MAN, DRAW_LIMIT, LIGHT, LIGHT_KING, LIGHT_MAN} from '../src/constants.js';
import {Engine1D} from '../src/engine-1d.js';
import {Engine2D} from '../src/engine-2d.js';

const square = (row, column) => row * 8 + column;

function setUp(Engine, turn, pieces) {
    const board = new Array(64).fill(0);
    pieces.forEach(([row, column, piece]) => {
        board[square(row, column)] = piece;
    });
    const engine = new Engine();
    engine.load(board, turn);
    return engine;
}

function countPositions(engine, depth) {
    if (depth === 0) {
        return 1;
    }
    return engine.getMoves().reduce((total, move) => {
        const next = engine.clone();
        next.play(move);
        return total + countPositions(next, depth - 1);
    }, 0);
}

function normalize(moves) {
    return moves.map((move) => JSON.stringify(move)).sort();
}

for (const Engine of [Engine1D, Engine2D]) {
    test(`${Engine.label}: matches the known number of positions`, () => {
        // Published perft figures for English draughts.
        const expected = [1, 7, 49, 302, 1469, 7361, 36768];
        expected.forEach((count, depth) => assert.equal(countPositions(new Engine(), depth), count));
    });

    test(`${Engine.label}: does not wrap around the edges`, () => {
        const engine = setUp(Engine, DARK, [[2, 7, DARK_MAN], [3, 0, DARK_MAN], [7, 0, LIGHT_MAN]]);
        assert.deepEqual(normalize(engine.getMoves()), normalize([
            {path: [square(2, 7), square(3, 6)], captures: []},
            {path: [square(3, 0), square(4, 1)], captures: []}
        ]));
    });

    test(`${Engine.label}: captures are compulsory and go on to the end`, () => {
        const engine = setUp(Engine, DARK, [[0, 1, DARK_MAN], [2, 7, DARK_MAN], [1, 2, LIGHT_MAN], [3, 4, LIGHT_MAN]]);
        const moves = engine.getMoves();
        assert.deepEqual(moves, [{path: [square(0, 1), square(2, 3), square(4, 5)], captures: [square(1, 2), square(3, 4)]}]);
        engine.play(moves[0]);
        assert.equal(engine.getResult(), DARK);
    });

    test(`${Engine.label}: a man is crowned, and stops there`, () => {
        const engine = setUp(Engine, DARK, [[5, 2, DARK_MAN], [6, 3, LIGHT_MAN], [6, 5, LIGHT_MAN]]);
        const moves = engine.getMoves();
        assert.equal(moves.length, 1);
        assert.deepEqual(moves[0].captures, [square(6, 3)]);
        engine.play(moves[0]);
        assert.equal(engine.getBoard()[square(7, 4)], DARK_KING);
    });

    test(`${Engine.label}: a king can capture in a circle`, () => {
        const engine = setUp(Engine, LIGHT, [[1, 2, LIGHT_KING], [2, 3, DARK_MAN], [4, 3, DARK_MAN], [4, 1, DARK_MAN], [2, 1, DARK_MAN]]);
        const moves = engine.getMoves();
        assert.equal(moves.length, 2);
        assert.ok(moves.every((move) => move.captures.length === 4 && move.path[4] === move.path[0]));
        engine.play(moves[0]);
        assert.equal(engine.getBoard()[square(1, 2)], LIGHT_KING);
    });

    test(`${Engine.label}: a blocked side loses`, () => {
        const engine = setUp(Engine, DARK, [[0, 1, DARK_MAN], [1, 0, LIGHT_MAN], [1, 2, LIGHT_MAN], [2, 3, LIGHT_MAN]]);
        assert.equal(engine.getResult(), LIGHT);
    });

    test(`${Engine.label}: kings that go nowhere draw`, () => {
        const engine = setUp(Engine, DARK, [[0, 1, DARK_KING], [7, 6, LIGHT_KING]]);
        engine.quietMoves = DRAW_LIMIT - 1;
        assert.equal(engine.getResult(), null);
        engine.play(engine.getMoves()[0]);
        assert.equal(engine.getResult(), 'draw');
    });

    test(`${Engine.label}: the computer takes the bigger capture`, () => {
        const engine = setUp(Engine, DARK, [[0, 1, DARK_MAN], [0, 7, DARK_MAN], [1, 2, LIGHT_MAN], [3, 4, LIGHT_MAN], [1, 6, LIGHT_MAN], [7, 0, LIGHT_MAN]]);
        assert.equal(chooseMove(engine, 4).captures.length, 2);
    });
}

test('both engines agree throughout random games', () => {
    let seed = 7;
    const random = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
    for (let i = 0; i < 100; i++) {
        const first = new Engine1D();
        const second = new Engine2D();
        while (first.getResult() === null) {
            const moves = first.getMoves();
            assert.deepEqual(normalize(moves), normalize(second.getMoves()));
            const move = moves[Math.floor(random() * moves.length)];
            first.play(move);
            second.play(move);
            assert.deepEqual(first.getBoard(), second.getBoard());
        }
        assert.equal(first.getResult(), second.getResult());
    }
});
