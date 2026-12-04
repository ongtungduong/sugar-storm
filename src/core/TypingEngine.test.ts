import { describe, expect, it } from 'vitest';
import type { Target } from './types';
import { TypingEngine } from './TypingEngine';

const t = (id: string, text: string, y: number, spawnedAt = 0): Target => ({ id, text, y, spawnedAt });

const typeAll = (engine: TypingEngine, keys: string, targets: Target[]) =>
  [...keys].map((k) => engine.input(k, targets));

describe('TypingEngine', () => {
  it('locks the matching target nearest the bottom (largest y)', () => {
    const e = new TypingEngine();
    const targets = [t('a', 'cat', 100), t('b', 'cow', 300), t('c', 'dog', 500)];
    expect(e.input('c', targets)).toEqual({ kind: 'lock', targetId: 'b' });
    expect(e.locked).toEqual({ targetId: 'b', typed: 1 });
  });

  it('breaks a y tie by the earlier spawnedAt, regardless of array order', () => {
    const e = new TypingEngine();
    const targets = [t('late', 'cat', 200, 50), t('early', 'cup', 200, 10)];
    expect(e.input('c', targets)).toEqual({ kind: 'lock', targetId: 'early' });
  });

  it('returns miss when nothing matches while unlocked', () => {
    const e = new TypingEngine();
    expect(e.input('z', [t('a', 'cat', 1)])).toEqual({ kind: 'miss' });
    expect(e.locked).toBeNull();
  });

  it('hits on correct chars and completes, then unlocks', () => {
    const e = new TypingEngine();
    const targets = [t('a', 'cat', 1)];
    expect(typeAll(e, 'cat', targets)).toEqual([
      { kind: 'lock', targetId: 'a' },
      { kind: 'hit', targetId: 'a' },
      { kind: 'complete', targetId: 'a' },
    ]);
    expect(e.locked).toBeNull();
  });

  it('wrong char while locked is a miss and keeps progress', () => {
    const e = new TypingEngine();
    const targets = [t('a', 'cat', 1), t('b', 'xylo', 2)];
    e.input('c', targets);
    e.input('a', targets);
    expect(e.input('x', targets)).toEqual({ kind: 'miss', targetId: 'a' });
    expect(e.locked).toEqual({ targetId: 'a', typed: 2 });
    expect(e.input('t', targets)).toEqual({ kind: 'complete', targetId: 'a' });
  });

  it('cancel clears the lock', () => {
    const e = new TypingEngine();
    const targets = [t('a', 'cat', 1), t('b', 'cow', 0)];
    e.input('c', targets);
    e.cancel();
    expect(e.locked).toBeNull();
    // next key is treated as fresh unlocked input
    expect(e.input('c', targets)).toEqual({ kind: 'lock', targetId: 'a' });
  });

  it('release clears the lock only for the matching id', () => {
    const e = new TypingEngine();
    const targets = [t('a', 'cat', 1)];
    e.input('c', targets);
    e.release('other');
    expect(e.locked).toEqual({ targetId: 'a', typed: 1 });
    e.release('a');
    expect(e.locked).toBeNull();
  });

  it('auto-releases when the locked target vanished and treats the key as unlocked input', () => {
    const e = new TypingEngine();
    e.input('c', [t('a', 'cat', 1), t('b', 'dog', 0)]);
    expect(e.input('d', [t('b', 'dog', 0)])).toEqual({ kind: 'lock', targetId: 'b' });
    expect(e.locked).toEqual({ targetId: 'b', typed: 1 });
  });

  it('auto-release with no match on remaining targets is a miss', () => {
    const e = new TypingEngine();
    e.input('c', [t('a', 'cat', 1)]);
    expect(e.input('a', [])).toEqual({ kind: 'miss' });
    expect(e.locked).toBeNull();
  });

  it('treats space as a normal character in phrases', () => {
    const e = new TypingEngine();
    const targets = [t('boss', 'big cake', 1)];
    const events = typeAll(e, 'big cake', targets);
    expect(events[0]).toEqual({ kind: 'lock', targetId: 'boss' });
    expect(events[3]).toEqual({ kind: 'hit', targetId: 'boss' });
    expect(events.at(-1)).toEqual({ kind: 'complete', targetId: 'boss' });
  });

  it('wrong char instead of space is a miss', () => {
    const e = new TypingEngine();
    const targets = [t('boss', 'big cake', 1)];
    typeAll(e, 'big', targets);
    expect(e.input('c', targets)).toEqual({ kind: 'miss', targetId: 'boss' });
    expect(e.locked).toEqual({ targetId: 'boss', typed: 3 });
  });

  it('is case-insensitive for input and target text', () => {
    const e = new TypingEngine();
    const targets = [t('a', 'Cat', 1)];
    expect(typeAll(e, 'cAT', targets).at(-1)).toEqual({ kind: 'complete', targetId: 'a' });
  });

  it.each(['Escape', 'Backspace', 'Shift', 'Enter', '1', '.', 'é', 'ă', '', 'ab'])(
    'ignores key %j without miss or state change',
    (key) => {
      const e = new TypingEngine();
      const targets = [t('a', 'cat', 1)];
      expect(e.input(key, [t('a', 'cat', 1)])).toEqual({ kind: 'ignored' });
      e.input('c', targets);
      expect(e.input(key, targets)).toEqual({ kind: 'ignored' });
      expect(e.locked).toEqual({ targetId: 'a', typed: 1 });
    },
  );

  it('a single-char target completes on the first key and stays unlocked', () => {
    const e = new TypingEngine();
    expect(e.input('a', [t('x', 'a', 1)])).toEqual({ kind: 'complete', targetId: 'x' });
    expect(e.locked).toBeNull();
  });

  it('space while nothing is locked is ignored, not a miss (habit between words)', () => {
    const e = new TypingEngine();
    const targets = [{ id: 'a', text: 'cat', y: 10, spawnedAt: 0 }];
    expect(e.input(' ', targets)).toEqual({ kind: 'ignored' });
    expect(e.locked).toBeNull();
  });
});
