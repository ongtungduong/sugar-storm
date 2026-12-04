import { describe, expect, it } from 'vitest';
import { formationPositions, FORMATION_ORDER } from './formations';

const W = 1280;
const MARGIN = 100;
const TOP = 70;
const BOTTOM = 400;

describe('formationPositions', () => {
  it('uses grid, v, wave for waves 1-3', () => {
    expect(FORMATION_ORDER).toEqual(['grid', 'v', 'wave']);
  });

  for (const kind of FORMATION_ORDER) {
    for (const count of [1, 6, 8, 10, 12, 14, 16]) {
      it(`${kind} x${count}: one slot per enemy, inside the formation band, no overlaps`, () => {
        const pts = formationPositions(kind, count, W);
        expect(pts).toHaveLength(count);
        for (const p of pts) {
          expect(p.x).toBeGreaterThanOrEqual(MARGIN);
          expect(p.x).toBeLessThanOrEqual(W - MARGIN);
          expect(p.y).toBeGreaterThanOrEqual(TOP);
          expect(p.y).toBeLessThanOrEqual(BOTTOM);
        }
        // labels need room: any two slots differ by >= 150px horizontally or >= 95px vertically (circle + label)
        for (let i = 0; i < pts.length; i++)
          for (let j = i + 1; j < pts.length; j++) {
            const dx = Math.abs(pts[i].x - pts[j].x);
            const dy = Math.abs(pts[i].y - pts[j].y);
            expect(dx >= 150 || dy >= 95).toBe(true);
          }
      });
    }
  }
});
