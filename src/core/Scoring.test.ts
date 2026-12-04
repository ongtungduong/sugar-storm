import { describe, expect, it } from 'vitest';
import { Scoring } from './Scoring';

function keys(s: Scoring, correct: number, wrong: number): void {
  for (let i = 0; i < correct; i++) s.onKey(true);
  for (let i = 0; i < wrong; i++) s.onKey(false);
}
function words(s: Scoring, n: number): void {
  for (let i = 0; i < n; i++) s.onWordComplete(1);
}

describe('Scoring', () => {
  it('accuracy is 1 with no keys', () => {
    expect(new Scoring().summary(1000, true).accuracy).toBe(1);
  });

  it('wpm = (correct/5)/minutes, rounded to 1 decimal; 0 when elapsed 0', () => {
    const s = new Scoring();
    keys(s, 50, 0);
    expect(s.summary(60000, true).wpm).toBe(10);
    expect(s.summary(0, true).wpm).toBe(0);
    const t = new Scoring();
    keys(t, 7, 0);
    expect(t.summary(60000, true).wpm).toBe(1.4);
    expect(t.summary(70000, true).wpm).toBe(1.2);
  });

  it('wrong key resets streak', () => {
    const s = new Scoring();
    words(s, 3);
    expect(s.streak).toBe(3);
    s.onKey(false);
    expect(s.streak).toBe(0);
    expect(s.summary(1000, true).maxStreak).toBe(3);
  });

  it('multiplier x2 at streak 5, x3 at 15; points = len*10*mult', () => {
    const s = new Scoring();
    words(s, 3);
    expect(s.multiplier).toBe(1);
    s.onWordComplete(1);
    expect(s.multiplier).toBe(1);
    expect(s.onWordComplete(4).points).toBe(80); // streak 5 -> x2
    expect(s.multiplier).toBe(2);
    words(s, 9);
    expect(s.streak).toBe(14);
    expect(s.multiplier).toBe(2);
    expect(s.onWordComplete(2).points).toBe(60); // streak 15 -> x3
    expect(s.multiplier).toBe(3);
    expect(s.summary(1000, true).score).toBe(360);
  });

  it('power-up at streaks 10 and 20 only', () => {
    const s = new Scoring();
    const flags: number[] = [];
    for (let i = 1; i <= 21; i++) if (s.onWordComplete(1).earnedPowerUp) flags.push(i);
    expect(flags).toEqual([10, 20]);
  });

  it('stars at exact thresholds', () => {
    const a = new Scoring(); keys(a, 85, 15);
    expect(a.summary(1000, true).stars).toBe(2);
    const b = new Scoring(); keys(b, 84, 16);
    expect(b.summary(1000, true).stars).toBe(1);
    const c = new Scoring(); keys(c, 95, 5);
    expect(c.summary(1000, true).stars).toBe(3);
    const d = new Scoring(); keys(d, 94, 6);
    expect(d.summary(1000, true).stars).toBe(2);
  });

  it('lost life blocks 3 stars but keeps 2', () => {
    const s = new Scoring(); keys(s, 100, 0); s.onLifeLost();
    expect(s.summary(1000, true).stars).toBe(2);
  });

  it('lost game = 0 stars', () => {
    const s = new Scoring(); keys(s, 100, 0);
    expect(s.summary(1000, false).stars).toBe(0);
  });

  it('a word that contained a wrong key does not count toward the streak', () => {
    const s = new Scoring();
    s.onKey(true);
    s.onKey(false);
    s.onKey(true);
    s.onWordComplete(3);
    expect(s.streak).toBe(0);
    s.onKey(true);
    s.onWordComplete(1);
    expect(s.streak).toBe(1);
  });

  it('a dirty word (streak stays 0) never earns a power-up', () => {
    const s = new Scoring();
    s.onKey(false);
    expect(s.onWordComplete(3).earnedPowerUp).toBe(false);
  });
});
