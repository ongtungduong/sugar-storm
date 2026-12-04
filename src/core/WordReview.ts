import type { WordEntry } from './types';

export type ReviewStatus = 'hit' | 'typo' | 'missed';

export interface ReviewRow {
  id: string;
  word: string;
  vi: string;
  status: ReviewStatus;
  /** Typo or missed: counts as a miss in wordStats (spaced review later). */
  struggled: boolean;
}

const RANK: Record<ReviewStatus, number> = { hit: 0, typo: 1, missed: 2 };

/** Collects how each word of a level went, for the end-of-level review list. */
export class WordReview {
  private readonly byWord = new Map<string, ReviewRow>();

  hit(e: WordEntry): void {
    this.mark(e, 'hit');
  }

  typo(e: WordEntry): void {
    this.mark(e, 'typo');
  }

  missed(e: WordEntry): void {
    this.mark(e, 'missed');
  }

  rows(): ReviewRow[] {
    return [...this.byWord.values()].map((r) => ({ ...r }));
  }

  private mark(e: WordEntry, status: ReviewStatus): void {
    const prev = this.byWord.get(e.word);
    if (prev && RANK[prev.status] >= RANK[status]) return;
    this.byWord.set(e.word, { id: e.id, word: e.word, vi: e.vi, status, struggled: status !== 'hit' });
  }
}
