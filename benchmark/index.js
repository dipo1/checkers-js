import {Engine1D} from '../src/engine-1d.js';
import {Engine2D} from '../src/engine-2d.js';
import {measure} from '../src/measure.js';

const rounds = 5;

for (const Engine of [Engine1D, Engine2D]) {
    // Once to warm up, then the best of the rounds.
    measure(Engine);
    const rates = Array.from({length: rounds}, () => measure(Engine).rate);
    console.log(`${Engine.label}: ${Math.round(Math.max(...rates)).toLocaleString('en')} positions per second`);
}
