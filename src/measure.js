/** Count positions per second at the given depth. */
export function measure(Engine, depth = 7) {
    const start = performance.now();
    const positions = count(new Engine(), depth);
    const milliseconds = performance.now() - start;
    return {positions, milliseconds, rate: positions / milliseconds * 1000};
}

function count(engine, depth) {
    if (depth === 0) {
        return 1;
    }
    let total = 0;
    for (const move of engine.getMoves()) {
        const next = engine.clone();
        next.play(move);
        total += count(next, depth - 1);
    }
    return total;
}
