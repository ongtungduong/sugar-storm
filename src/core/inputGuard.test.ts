import { describe, expect, it } from 'vitest';
import { detectImeIssue, isTouchOnly } from './inputGuard';

const k = (key: string, extra: Partial<{ isComposing: boolean; keyCode: number }> = {}) => ({ key, isComposing: false, keyCode: 65, ...extra });

describe('detectImeIssue', () => {
  it('flags composition (macOS Telex, any IME)', () => {
    expect(detectImeIssue(k('a', { isComposing: true }))).toBe(true);
    expect(detectImeIssue(k('Process', { keyCode: 229 }))).toBe(true);
    expect(detectImeIssue(k('a', { keyCode: 229 }))).toBe(true);
  });

  it('flags Vietnamese letters injected by Unikey/EVKey', () => {
    for (const ch of ['ơ', 'ă', 'ê', 'đ', 'á', 'ộ', 'Ư']) expect(detectImeIssue(k(ch, { keyCode: 0 }))).toBe(true);
  });

  it('does not flag plain typing or control keys', () => {
    for (const key of ['a', 'Z', ' ', '1', 'Enter', 'Escape', 'Backspace', 'Shift', 'ArrowLeft']) {
      expect(detectImeIssue(k(key))).toBe(false);
    }
  });
});

describe('isTouchOnly', () => {
  const media = (coarse: boolean, hover: boolean) => (q: string) => ({ matches: q.includes('coarse') ? coarse : hover });

  it('true for phones/tablets without a mouse', () => {
    expect(isTouchOnly(media(true, false))).toBe(true);
  });

  it('false for desktops and laptops', () => {
    expect(isTouchOnly(media(false, true))).toBe(false);
    expect(isTouchOnly(media(true, true))).toBe(false); // touch laptop with trackpad
  });

  it('false when matchMedia is unavailable', () => {
    expect(isTouchOnly(undefined)).toBe(false);
  });
});
