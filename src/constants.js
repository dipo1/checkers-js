export const DARK = 'dark';
export const LIGHT = 'light';

export const EMPTY = 0;
export const DARK_MAN = 1;
export const DARK_KING = 2;
export const LIGHT_MAN = -1;
export const LIGHT_KING = -2;

/** Moves in a row, by either side, without a capture or a man moving, before the game is a draw. */
export const DRAW_LIMIT = 80;

export function opponentOf(side) {
    return side === DARK ? LIGHT : DARK;
}
