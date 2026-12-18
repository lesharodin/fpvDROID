import { test, expect } from 'vitest';
import { trace, demoBand } from './spectrum.js';

test('skip unseen bins, clip to the selected band and dB scale', () => {
  const data = { first_mhz: 5657, bin_mhz: 1, db: [22,-1,30,null,65,21] };
  expect(trace(data,5658,5661)).toBe('M0.00 240.00L333.33 120.00M1000.00 0.00');
});
test('low band demo does not invent an out-of-range carrier', () => {
  expect(demoBand(5300,5650,1).carriers).toEqual([]);
});
