import { gameConfig } from '../config/gameConfig';
import type { PowerUp } from './types';

const TYPES: readonly PowerUp[] = ['bomb', 'freeze', 'shield'];

/** Number keys never clash with words: words are a-z and space only. */
export const POWER_UP_KEYS: Readonly<Record<string, PowerUp>> = { '1': 'bomb', '2': 'freeze', '3': 'shield' };

export function randomPowerUp(rng: () => number = Math.random): PowerUp {
  return TYPES[Math.min(TYPES.length - 1, Math.floor(rng() * TYPES.length))];
}

/** Earned power-ups waiting to be used; a full inventory drops new ones. */
export class PowerUpInventory {
  private readonly held: PowerUp[] = [];

  get items(): readonly PowerUp[] {
    return this.held;
  }

  add(p: PowerUp): boolean {
    if (this.held.length >= gameConfig.powerUps.maxSlots) return false;
    this.held.push(p);
    return true;
  }

  use(p: PowerUp): boolean {
    const i = this.held.indexOf(p);
    if (i < 0) return false;
    this.held.splice(i, 1);
    return true;
  }

  count(p: PowerUp): number {
    return this.held.filter((x) => x === p).length;
  }
}
