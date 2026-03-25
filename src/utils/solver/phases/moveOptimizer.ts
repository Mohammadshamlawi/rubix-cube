/**
 * Post-processing move optimizer.
 *
 * Reduces move count by:
 * 1. Cancelling inverse pairs: R R' → nothing
 * 2. Merging same-face moves: R R → R2, R R2 → R', R2 R2 → nothing
 * 3. Reordering commuting moves to enable more cancellations
 * 4. Repeating until stable
 */

interface MoveToken {
  face: string;     // R, L, U, D, F, B, M, etc.
  modifier: number; // 1 = CW, -1 = CCW (prime), 2 = double
}

/** Faces that commute (can be reordered freely) */
const COMMUTING_PAIRS: [string, string][] = [
  ['R', 'L'],
  ['U', 'D'],
  ['F', 'B'],
];

function commutes(a: string, b: string): boolean {
  return COMMUTING_PAIRS.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
}

function parseMove(token: string): MoveToken | null {
  const match = token.match(/^([URFDLBMES])(['2]?)$/);
  if (!match) return null;
  const face = match[1];
  const mod = match[2];
  if (mod === "'") return { face, modifier: -1 };
  if (mod === '2') return { face, modifier: 2 };
  return { face, modifier: 1 };
}

function moveToString(m: MoveToken): string {
  if (m.modifier === 1) return m.face;
  if (m.modifier === -1) return m.face + "'";
  if (m.modifier === 2) return m.face + '2';
  return ''; // modifier 0 = identity = remove
}

/**
 * Add two move modifiers on the same face.
 * Returns the net modifier (0 means cancels out).
 *
 * Modifiers are in quarter turns: 1 = CW, -1 = CCW, 2 = half turn
 * We normalize to 0..3 quarter turns, then map back.
 */
function addModifiers(a: number, b: number): number {
  // Convert to quarter turns (0-3)
  const toQT = (m: number): number => ((m % 4) + 4) % 4;
  const combined = toQT(toQT(a) + toQT(b));
  if (combined === 0) return 0;  // cancel
  if (combined === 1) return 1;  // CW
  if (combined === 2) return 2;  // double
  if (combined === 3) return -1; // CCW (prime)
  return combined;
}

/**
 * Single pass: merge consecutive same-face moves and cancel inverses.
 * Returns true if any changes were made.
 */
function mergePass(moves: MoveToken[]): boolean {
  let changed = false;
  let i = 0;

  while (i < moves.length - 1) {
    if (moves[i].face === moves[i + 1].face) {
      // Same face: merge
      const combined = addModifiers(moves[i].modifier, moves[i + 1].modifier);
      if (combined === 0) {
        // Cancel out
        moves.splice(i, 2);
        changed = true;
        if (i > 0) i--; // step back to check new neighbors
      } else {
        // Merge into single move
        moves[i] = { face: moves[i].face, modifier: combined };
        moves.splice(i + 1, 1);
        changed = true;
      }
    } else {
      i++;
    }
  }

  return changed;
}

/**
 * Reorder commuting moves to bring same-face moves together.
 * E.g., R L R' → L R R' → L (after merge)
 * Returns true if any swaps were made.
 */
function reorderPass(moves: MoveToken[]): boolean {
  let changed = false;

  for (let i = 0; i < moves.length - 2; i++) {
    const a = moves[i];
    const b = moves[i + 1];
    const c = moves[i + 2];

    // If a and b commute, and a.face === c.face, swap a and b
    if (commutes(a.face, b.face) && a.face === c.face) {
      moves[i] = b;
      moves[i + 1] = a;
      changed = true;
    }
  }

  return changed;
}

/**
 * Optimize a sequence of move notation tokens.
 * Input: ["R", "U", "R'", "R", "U'", ...] (array of tokens)
 * Output: optimized array of tokens
 */
export function optimizeMoves(tokens: string[]): string[] {
  const moves: MoveToken[] = [];
  for (const token of tokens) {
    const parsed = parseMove(token);
    if (parsed) moves.push(parsed);
    // Skip unparseable tokens (shouldn't happen, but safe)
  }

  // Iterate until stable
  const MAX_ITERATIONS = 20;
  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    let changed = false;
    if (mergePass(moves)) changed = true;
    if (reorderPass(moves)) changed = true;
    if (mergePass(moves)) changed = true; // merge again after reorder
    if (!changed) break;
  }

  return moves.map(moveToString).filter(Boolean);
}
