import type { Solver } from '../algorithmSolver';
import { applyU, snapshotCubies } from './phaseUtils';

// Ua perm: 3-cycle UF→UL→UR (UB fixed), preserves corners
const U_PERM_A = "R U' R U R U R U' R' U' R2";

/**
 * Phase 7: Permute U-layer edges into correct positions.
 *
 * Uses Ua perm with U-conjugation. Since conjugation preserves corners,
 * the correct combination should yield solved edges AND corners at AUF=0.
 * We check isSolved() to ensure both are correct.
 */
export function solvePermuteEdges(solver: Solver): void {
  for (let u = 0; u < 4; u++) {
    if (solver.isSolved()) return;
    solver.apply('U');
  }

  const baseCubies = snapshotCubies(solver.cubies);
  const baseMoves = [...solver.moves];

  for (let setup = 0; setup < 4; setup++) {
    for (let count = 1; count <= 2; count++) {
      solver.cubies = snapshotCubies(baseCubies);
      solver.moves = [...baseMoves];

      applyU(solver, setup);
      for (let i = 0; i < count; i++) solver.apply(U_PERM_A);
      applyU(solver, (4 - setup) % 4);

      for (let u = 0; u < 4; u++) {
        if (solver.isSolved()) return;
        solver.apply('U');
      }
    }
  }

  for (let s1 = 0; s1 < 4; s1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      solver.cubies = snapshotCubies(baseCubies);
      solver.moves = [...baseMoves];

      applyU(solver, s1);
      solver.apply(U_PERM_A);
      applyU(solver, (4 - s1) % 4);

      applyU(solver, s2);
      solver.apply(U_PERM_A);
      applyU(solver, (4 - s2) % 4);

      for (let u = 0; u < 4; u++) {
        if (solver.isSolved()) return;
        solver.apply('U');
      }
    }
  }

  // Fallback: restore base state
  solver.cubies = snapshotCubies(baseCubies);
  solver.moves = [...baseMoves];
}
