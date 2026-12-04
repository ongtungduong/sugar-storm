import { describe, expect, it } from 'vitest';
import { planetOrder } from './planets';
import type { Topic } from './types';

const t = (id: string, level: Topic['level']): Topic => ({ id, level, nameVi: id, phrases: [] });

describe('planetOrder', () => {
  it('groups topic ids by level in file order, every level present', () => {
    expect(planetOrder([t('a1', 'starters'), t('b1', 'movers'), t('a2', 'starters')])).toEqual({
      starters: ['a1', 'a2'], movers: ['b1'], flyers: [], adult: [],
    });
  });
});
