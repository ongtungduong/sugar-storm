export type FormationKind = 'grid' | 'v' | 'wave';

/** Formation per wave: wave 1 grid, wave 2 V, wave 3 wave (spec: Cấu trúc nội dung). */
export const FORMATION_ORDER: readonly FormationKind[] = ['grid', 'v', 'wave'];

export interface Point {
  x: number;
  y: number;
}

const MARGIN = 100;
const MAX_PER_ROW = 5;
const ROW_GAP = 95;
const TOP = 70;
const WAVE_AMPLITUDE = 20;

/** Slot positions in the top band (y 70..400), spaced so word labels never overlap. */
export function formationPositions(kind: FormationKind, count: number, width: number): Point[] {
  switch (kind) {
    case 'grid':
      return layoutRows(evenRows(count), width, TOP);
    case 'v':
      return layoutRows(triangleRows(count) ?? evenRows(count), width, TOP);
    case 'wave':
      // Columns are shared across rows and offset by x, so each column moves together (rows stay ROW_GAP apart).
      return layoutRows(evenRows(count), width, TOP + WAVE_AMPLITUDE, true).map((p) => ({
        x: p.x,
        y: Math.round(p.y + Math.sin(p.x / 140) * WAVE_AMPLITUDE),
      }));
  }
}

/** Rows of up to five, as even as possible. */
function evenRows(count: number): number[] {
  const rows = Math.ceil(count / MAX_PER_ROW);
  const base = Math.floor(count / rows);
  const extra = count % rows;
  return Array.from({ length: rows }, (_, i) => base + (i < extra ? 1 : 0));
}

/** Widest row first, each row one shorter (5,4,3,2,1); null when it cannot hold count. */
function triangleRows(count: number): number[] | null {
  const rows: number[] = [];
  let left = count;
  for (let size = MAX_PER_ROW; size >= 1 && left > 0; size--) {
    rows.push(Math.min(size, left));
    left -= size;
  }
  return left > 0 ? null : rows;
}

function colSpacing(width: number, n: number): number {
  return n <= 1 ? 0 : Math.min(270, (width - 2 * MARGIN) / (n - 1));
}

/** sharedColumns: every row starts at the widest row's left edge, so columns line up. */
function layoutRows(rows: number[], width: number, top: number, sharedColumns = false): Point[] {
  const spacing = colSpacing(width, MAX_PER_ROW);
  const widest = Math.max(...rows);
  const pts: Point[] = [];
  rows.forEach((n, r) => {
    const rowWidth = ((sharedColumns ? widest : n) - 1) * spacing;
    const left = width / 2 - rowWidth / 2;
    for (let c = 0; c < n; c++) pts.push({ x: Math.round(left + c * spacing), y: top + r * ROW_GAP });
  });
  return pts;
}
