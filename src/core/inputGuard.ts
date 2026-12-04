type MatchMedia = ((query: string) => { matches: boolean }) | undefined;

const IME_KEYCODE = 229;
/** A single non-ASCII letter: what Unikey/EVKey inject when they rewrite "ow" into "ơ". */
const ACCENTED_LETTER = /^[^\x00-\x7F]$/u;

/** True when a Vietnamese (or any) IME is altering keystrokes, so typing would look wrong. */
export function detectImeIssue(e: { key: string; isComposing: boolean; keyCode: number }): boolean {
  if (e.isComposing || e.keyCode === IME_KEYCODE) return true;
  return ACCENTED_LETTER.test(e.key) && e.key.toLowerCase() !== e.key.toUpperCase();
}

function browserMatchMedia(): MatchMedia {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? (q) => window.matchMedia(q) : undefined;
}

/** Touch screen with no hover-capable pointer: a phone or tablet without mouse/trackpad. */
export function isTouchOnly(matchMedia: MatchMedia = browserMatchMedia()): boolean {
  if (!matchMedia) return false;
  return matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches;
}
