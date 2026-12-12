import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from '../public/weight.js';

test('counts individual pieces, includes the empty bag, and reports overweight plans', () => {
  const items = [
    { quantity: 3, grams: 150, packed: true },
    { quantity: 1, grams: 800, packed: false }
  ];
  assert.deepEqual(summarize(items, 600, 1750), {
    pieces: 4, packedPieces: 3, plannedGrams: 1850, packedGrams: 1050, headroom: -100
  });
  assert.equal(summarize([], 0, 7000).headroom, 7000);
});
