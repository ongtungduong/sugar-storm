import { describe, expect, it } from 'vitest';
import { PowerUpInventory, POWER_UP_KEYS, randomPowerUp } from './PowerUpInventory';

describe('PowerUpInventory', () => {
  it('holds at most maxSlots (3) power-ups; extra ones are dropped', () => {
    const inv = new PowerUpInventory();
    expect(inv.add('bomb')).toBe(true);
    expect(inv.add('freeze')).toBe(true);
    expect(inv.add('bomb')).toBe(true);
    expect(inv.add('shield')).toBe(false);
    expect(inv.items).toEqual(['bomb', 'freeze', 'bomb']);
  });

  it('use(type) consumes one of that type and reports whether it had one', () => {
    const inv = new PowerUpInventory();
    inv.add('bomb');
    inv.add('bomb');
    expect(inv.use('freeze')).toBe(false);
    expect(inv.use('bomb')).toBe(true);
    expect(inv.count('bomb')).toBe(1);
  });

  it('keys 1/2/3 map to bomb/freeze/shield', () => {
    expect(POWER_UP_KEYS).toEqual({ '1': 'bomb', '2': 'freeze', '3': 'shield' });
  });

  it('randomPowerUp picks each type from the rng', () => {
    expect(randomPowerUp(() => 0)).toBe('bomb');
    expect(randomPowerUp(() => 0.5)).toBe('freeze');
    expect(randomPowerUp(() => 0.99)).toBe('shield');
  });
});
