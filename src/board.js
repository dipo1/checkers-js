/** Draws a game on a table: one row per `tr` and one square per `td`, with a button in each dark one. */
export class Board {
    constructor(table, onPress) {
        this.buttons = new Map();
        const body = table.createTBody();
        for (let row = 0; row < 8; row++) {
            const line = body.insertRow();
            for (let column = 0; column < 8; column++) {
                const cell = line.insertCell();
                if ((row + column) % 2 === 1) {
                    const square = row * 8 + column;
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.addEventListener('click', () => onPress(square));
                    cell.className = 'dark';
                    cell.append(button);
                    this.buttons.set(square, button);
                }
            }
        }
    }

    render(game, {isLocked, nameOf}) {
        const pieces = game.engine.getBoard();
        const movable = new Set(isLocked ? [] : game.engine.getMoves().map((move) => move.path[0]));
        const targets = new Set(isLocked ? [] : game.getSelectedMoves().map((move) => move.path[move.path.length - 1]));
        for (const [square, button] of this.buttons) {
            const piece = pieces[square];
            const isTarget = targets.has(square);
            button.classList.toggle('playable', movable.has(square));
            button.classList.toggle('selected', square === game.selected);
            button.classList.toggle('target', isTarget);
            button.dataset.name = nameOf(square);
            button.setAttribute('aria-label', describe(square, piece, isTarget));
            button.parentElement.classList.toggle('last', game.lastMove?.path.includes(square) ?? false);
            button.replaceChildren(...(piece === 0 ? [] : [createPiece(piece)]));
        }
    }
}

function createPiece(piece) {
    const element = document.createElement('span');
    element.className = `piece ${piece > 0 ? 'dark-side' : 'light-side'}`;
    element.textContent = Math.abs(piece) === 2 ? '♛' : '';
    return element;
}

function describe(square, piece, isTarget) {
    const place = `Row ${Math.floor(square / 8) + 1}, column ${square % 8 + 1}`;
    const name = piece === 0 ? 'empty' : `${piece > 0 ? 'red' : 'white'} ${Math.abs(piece) === 2 ? 'king' : 'man'}`;
    return `${place}, ${name}${isTarget ? ', move here' : ''}`;
}
