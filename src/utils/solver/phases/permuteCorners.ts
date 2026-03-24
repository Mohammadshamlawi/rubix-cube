import type { Solver } from '../algorithmSolver';
import { CORNERS } from '../types';
import { applyU, saveSolver, restoreSolver } from './phaseUtils';

/** Aa perm: corner 3-cycle. Orientation-preserving. UFL fixed. */
const AA_PERM = "R' F R' B2 R F' R' B2 R2";

/** T-perm: adjacent corner swap (UFR↔UBR) + edge swap (UR↔UL). */
const T_PERM = "R U R' U' R' F R2 U' R' U' R U R' F'";

/**
 * Phase 6: Permute U-layer corners into correct positions.
 *
 * Iterative approach:
 * - 4 correct (via AUF): done
 * - 2 correct (diagonal/adjacent swap, odd parity): apply T-perm to reduce to 0 or 1
 * - 1 correct: apply Aa perm (with AUF to place correct at UFL)
 * - 0 correct: apply Aa perm to create 1+
 */
export function solvePermuteCorners(solver: Solver): void {
  const MAX_ITER = 20;

  for (let iter = 0; iter < MAX_ITER; iter++) {
    if (tryAUF(solver)) return;

    const count = bestAUFCount(solver);

    if (count === 2) {
      // Odd parity: apply T-perm to break the swap
      const base = saveSolver(solver);
      let best = 0;
      let bestSetup = 0;
      for (let s = 0; s < 4; s++) {
        restoreSolver(solver, base);
        applyU(solver, s);
        solver.apply(T_PERM);
        applyU(solver, (4 - s) % 4);
        const c = bestAUFCount(solver);
        if (c > best || (c !== 2 && best === 2)) { best = c; bestSetup = s; }
      }
      restoreSolver(solver, base);
      applyU(solver, bestSetup);
      solver.apply(T_PERM);
      applyU(solver, (4 - bestSetup) % 4);
    } else if (count === 1) {
      applyBestAUF(solver);
      placeCorrectAtUFL(solver);
      solver.apply(AA_PERM);
    } else {
      solver.apply(AA_PERM);
    }
  }
}

function tryAUF(solver: Solver): boolean {
  for (let u = 0; u < 4; u++) {
    if (allInPosition(solver)) return true;
    solver.apply('U');
  }
  return false;
}

function bestAUFCount(solver: Solver): number {
  let best = countCorrect(solver);
  for (let u = 1; u <= 3; u++) {
    solver.apply('U');
    const c = countCorrect(solver);
    if (c > best) best = c;
  }
  solver.apply('U');
  return best;
}

function applyBestAUF(solver: Solver): void {
  let best = countCorrect(solver);
  let bestU = 0;
  for (let u = 1; u <= 3; u++) {
    solver.apply('U');
    const c = countCorrect(solver);
    if (c > best) { best = c; bestU = u; }
  }
  solver.apply('U');
  applyU(solver, bestU);
}

function placeCorrectAtUFL(solver: Solver): void {
  for (let u = 0; u < 4; u++) {
    if (isInPosition(solver, 'UFL')) return;
    solver.apply('U');
  }
}

function allInPosition(solver: Solver): boolean {
  return ['UFR', 'UFL', 'UBR', 'UBL'].every(n => isInPosition(solver, n));
}

function isInPosition(solver: Solver, slotName: string): boolean {
  const slot = CORNERS[slotName];
  const [x, y, z] = slot.pos;
  const stickers = slot.dirs.map(d => solver.getSticker(x, y, z, d));
  const expected = new Set(slot.faces);
  return stickers.every(s => s !== undefined && expected.has(s));
}

function countCorrect(solver: Solver): number {
  let count = 0;
  for (const name of ['UFR', 'UFL', 'UBR', 'UBL']) {
    if (isInPosition(solver, name)) count++;
  }
  return count;
}
