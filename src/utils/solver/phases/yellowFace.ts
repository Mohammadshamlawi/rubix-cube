import type { Solver } from '../algorithmSolver';
import { CORNERS } from '../types';
import { applyU, snapshotCubies } from './phaseUtils';

const SUNE = "R U R' U R U2 R'";
const ANTI_SUNE = "R U2 R' U' R U' R'";

/**
 * Phase 5: Orient U-layer corners so all U stickers face up.
 *
 * Uses Sune and Anti-Sune with state snapshots. When stuck at a count
 * (e.g., 2 oriented), intentionally worsens to break the cycle, since
 * going 2→0→1→4 is better than staying at 2 forever.
 */
export function solveYellowFace(solver: Solver): void {
  const MAX_ITER = 30;

  for (let iter = 0; iter < MAX_ITER; iter++) {
    const count = countOriented(solver);
    if (count === 4) return;

    const baseCubies = snapshotCubies(solver.cubies);
    const baseMoves = [...solver.moves];

    let bestCount = -1;
    let bestSetup = 0;
    let bestAlg = SUNE;

    for (const alg of [SUNE, ANTI_SUNE]) {
      for (let u = 0; u < 4; u++) {
        solver.cubies = snapshotCubies(baseCubies);
        solver.moves = [...baseMoves];
        applyU(solver, u);
        solver.apply(alg);
        const newCount = countOriented(solver);

        // Prefer: 4 > 3 > 1 > 0 > 2 (2 is the "trap" state — avoid staying there)
        const priority = newCount === count ? -1 : newCount;
        if (priority > bestCount) {
          bestCount = priority;
          bestSetup = u;
          bestAlg = alg;
        }
      }
    }

    solver.cubies = snapshotCubies(baseCubies);
    solver.moves = [...baseMoves];
    applyU(solver, bestSetup);
    solver.apply(bestAlg);
  }
}

function countOriented(solver: Solver): number {
  return ['UFR', 'UFL', 'UBR', 'UBL'].filter(n => {
    const [x, y, z] = CORNERS[n].pos;
    return solver.getSticker(x, y, z, 'py') === 'U';
  }).length;
}
