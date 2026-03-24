import type { Solver } from '../algorithmSolver';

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
  // First check if AUF alone solves everything
  for (let u = 0; u < 4; u++) {
    if (solver.isSolved()) return;
    solver.apply('U');
  }

  // Save base state
  const baseCubies = solver.cubies.map(c => ({ ...c, faceColors: { ...c.faceColors } }));
  const baseMoves = [...solver.moves];

  // Try all combinations: 4 setups × {1, 2} Ua applications
  // After each, try 4 AUF positions for isSolved
  for (let setup = 0; setup < 4; setup++) {
    for (let count = 1; count <= 2; count++) {
      solver.cubies = baseCubies.map(c => ({ ...c, faceColors: { ...c.faceColors } }));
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

  // Brute force: two conjugated Ua's with different setups
  for (let s1 = 0; s1 < 4; s1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      solver.cubies = baseCubies.map(c => ({ ...c, faceColors: { ...c.faceColors } }));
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

  // Fallback: restore base state (solver couldn't fix edges)
  solver.cubies = baseCubies.map(c => ({ ...c, faceColors: { ...c.faceColors } }));
  solver.moves = [...baseMoves];
}

function applyU(solver: Solver, n: number): void {
  const turns = n % 4;
  if (turns === 1) solver.apply('U');
  else if (turns === 2) solver.apply('U2');
  else if (turns === 3) solver.apply("U'");
}
