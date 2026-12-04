import { describe, expect, it } from 'vitest';
import { gameConfig } from '../config/gameConfig';
import { DifficultyDirector } from './DifficultyDirector';

const kills = (d: DifficultyDirector, n: number) => {
  for (let i = 0; i < n; i++) d.onKill();
};

describe('DifficultyDirector', () => {
  it('starts at 1', () => {
    expect(new DifficultyDirector('starters').speedMultiplier).toBe(1);
  });
  it('two misses 19.9s apart slow down', () => {
    const d = new DifficultyDirector('starters');
    d.onMiss(0);
    d.onMiss(19_900);
    expect(d.speedMultiplier).toBe(0.85);
  });
  it('two misses 20.1s apart do not', () => {
    const d = new DifficultyDirector('starters');
    d.onMiss(0);
    d.onMiss(20_100);
    expect(d.speedMultiplier).toBe(1);
  });
  it('clears history after slowing', () => {
    const d = new DifficultyDirector('starters');
    d.onMiss(0);
    d.onMiss(1000);
    d.onMiss(2000);
    expect(d.speedMultiplier).toBe(0.85);
  });
  it('floors at 0.6', () => {
    const d = new DifficultyDirector('starters');
    for (let i = 0; i < 20; i++) d.onMiss(i * 100);
    expect(d.speedMultiplier).toBe(0.6);
  });
  it('8 kills speed up, 7 do not', () => {
    const a = new DifficultyDirector('starters');
    kills(a, 7);
    expect(a.speedMultiplier).toBe(1);
    kills(a, 1);
    expect(a.speedMultiplier).toBe(1.05);
  });
  it('caps at 1.3', () => {
    const d = new DifficultyDirector('starters');
    kills(d, 8 * 20);
    expect(d.speedMultiplier).toBe(1.3);
  });
  it('a miss resets the kill streak', () => {
    const d = new DifficultyDirector('starters');
    kills(d, 7);
    d.onMiss(0);
    kills(d, 1);
    expect(d.speedMultiplier).toBe(1);
  });
  it('fallSpeed = base * multiplier', () => {
    const d = new DifficultyDirector('adult');
    d.onMiss(0);
    d.onMiss(1);
    expect(d.fallSpeed).toBeCloseTo(gameConfig.baseFallSpeed.adult * 0.85);
  });
});
