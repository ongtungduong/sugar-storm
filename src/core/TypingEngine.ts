import type { Target } from './types';

export type TypingEvent = {
  kind: 'lock' | 'hit' | 'complete' | 'miss' | 'ignored';
  targetId?: string;
};

const TYPABLE = /^[a-z ]$/;

/**
 * Lock-on typing rules (spec "Cơ chế gõ"). Pure logic: the caller feeds keys
 * plus the current on-screen targets, and maps Escape to cancel().
 */
export class TypingEngine {
  private lock: { targetId: string; typed: number } | null = null;

  input(key: string, targets: Target[]): TypingEvent {
    const ch = key.toLowerCase();
    if (!TYPABLE.test(ch)) return { kind: 'ignored' };

    if (this.lock) {
      const lockedId = this.lock.targetId;
      const target = targets.find((x) => x.id === lockedId);
      if (target) return this.advance(target, ch);
      this.lock = null; // target vanished (bomb, hit bottom): fall through as unlocked
    }

    if (ch === ' ') return { kind: 'ignored' }; // no target starts with a space; don't punish the habit
    const target = pickTarget(ch, targets);
    if (!target) return { kind: 'miss' };
    this.lock = { targetId: target.id, typed: 0 };
    const event = this.advance(target, ch);
    return event.kind === 'hit' ? { kind: 'lock', targetId: target.id } : event;
  }

  cancel(): void {
    this.lock = null;
  }

  release(targetId: string): void {
    if (this.lock?.targetId === targetId) this.lock = null;
  }

  get locked(): { targetId: string; typed: number } | null {
    return this.lock ? { ...this.lock } : null;
  }

  private advance(target: Target, ch: string): TypingEvent {
    const lock = this.lock!;
    const text = target.text.toLowerCase();
    if (text[lock.typed] !== ch) return { kind: 'miss', targetId: target.id };
    lock.typed += 1;
    if (lock.typed >= text.length) {
      this.lock = null;
      return { kind: 'complete', targetId: target.id };
    }
    return { kind: 'hit', targetId: target.id };
  }
}

/** Nearest the bottom (largest y); tie → spawned earlier. */
function pickTarget(ch: string, targets: Target[]): Target | undefined {
  let best: Target | undefined;
  for (const x of targets) {
    if (x.text.charAt(0).toLowerCase() !== ch) continue;
    if (!best || x.y > best.y || (x.y === best.y && x.spawnedAt < best.spawnedAt)) best = x;
  }
  return best;
}
