import {chooseMove} from './ai.js';
import {Board} from './board.js';
import {DARK, LIGHT} from './constants.js';
import {Engine1D} from './engine-1d.js';
import {Engine2D} from './engine-2d.js';
import {Game} from './game.js';
import {measure} from './measure.js';

const engines = {
    '1D': {
        Engine: Engine1D,
        nameOf: (square) => String(square + 1),
        explanation: 'A diagonal step adds or takes away 7 or 9. Numbers run on from one row to the next, so the tiles on each edge are listed by hand to stop pieces wrapping around.'
    },
    '2D': {
        Engine: Engine2D,
        nameOf: (square) => `${Math.floor(square / 8)},${square % 8}`,
        explanation: 'A diagonal step changes the row by one and the column by one. Leaving the board gives a row or a column that does not exist, so one check covers every edge.'
    }
};

const elements = Object.fromEntries(['board', 'status', 'explanation', 'new-game', 'undo', 'numbers', 'race', 'race-result'].map((id) => [id, document.getElementById(id)]));
const settings = {engine: '1D', opponent: 4, numbers: false};
const board = new Board(elements.board, press);
let game = new Game(engines[settings.engine].Engine);
let computerTimer = null;

function isComputerTurn() {
    return settings.opponent > 0 && game.engine.turn === LIGHT;
}

function press(square) {
    if (isComputerTurn() || game.engine.getResult() !== null) {
        return;
    }
    // Several captures can end on one square. The longest is taken.
    const moves = game.getSelectedMoves().filter((move) => move.path[move.path.length - 1] === square);
    if (moves.length > 0) {
        moves.sort((first, second) => second.captures.length - first.captures.length);
        game.play(moves[0]);
    } else {
        game.select(square);
    }
    update();
}

function update() {
    clearTimeout(computerTimer);
    const result = game.engine.getResult();
    const {nameOf, explanation} = engines[settings.engine];
    board.render(game, {isLocked: result !== null || isComputerTurn(), nameOf: settings.numbers ? nameOf : () => ''});
    elements.status.textContent = getStatus(result);
    elements.explanation.textContent = explanation;
    elements.undo.disabled = game.history.length === 0;
    if (result === null && isComputerTurn()) {
        computerTimer = setTimeout(() => {
            game.play(chooseMove(game.engine, settings.opponent));
            update();
        }, 350);
    }
}

function getStatus(result) {
    if (result === 'draw') {
        return 'Draw: 40 moves each without progress.';
    }
    if (result !== null) {
        return `${result === DARK ? 'Red' : 'White'} wins.`;
    }
    if (isComputerTurn()) {
        return 'White is thinking...';
    }
    const isCapture = game.engine.getMoves()[0].captures.length > 0;
    return `${game.engine.turn === DARK ? 'Red' : 'White'} to move${isCapture ? ', and must capture' : ''}.`;
}

function race() {
    elements.race.disabled = true;
    elements['race-result'].textContent = 'Running...';
    // Leaves the browser time to show that.
    setTimeout(() => {
        const depth = 6;
        // The first round only warms up.
        [Engine1D, Engine2D].forEach((Engine) => measure(Engine, depth));
        const results = [Engine1D, Engine2D].map((Engine) => {
            const {positions, milliseconds} = measure(Engine, depth);
            return `${Engine.label} took ${milliseconds.toFixed(0)} ms for ${positions.toLocaleString()} positions.`;
        });
        elements['race-result'].textContent = results.join(' ');
        elements.race.disabled = false;
    }, 50);
}

elements['new-game'].addEventListener('click', () => {
    game = new Game(engines[settings.engine].Engine);
    update();
});
elements.undo.addEventListener('click', () => {
    game.undo(settings.opponent > 0);
    update();
});
elements.race.addEventListener('click', race);
elements.numbers.addEventListener('change', () => {
    settings.numbers = elements.numbers.checked;
    update();
});
document.querySelectorAll('input[name="engine"]').forEach((input) => {
    input.checked = input.value === settings.engine;
    input.addEventListener('change', () => {
        settings.engine = input.value;
        game.switchEngine(engines[input.value].Engine);
        update();
    });
});
document.querySelectorAll('input[name="opponent"]').forEach((input) => {
    input.checked = Number(input.value) === settings.opponent;
    input.addEventListener('change', () => {
        settings.opponent = Number(input.value);
        update();
    });
});

update();
