import type { Solver } from '../algorithmSolver';
import { CORNERS } from '../types';
import { getUCornerRotation } from './phaseUtils';

/**
 * Insert algorithms: each swaps U-slot ↔ D-slot (plus some U-layer swaps).
 * Repeated application cycles through 3 corner orientations.
 * All preserve the D cross (no D rotations, face moves cancel out).
 */
const CORNER_INSERT: Record<string, string> = {
  DFR: "R U R' U'",
  DFL: "L' U' L U",
  DBR: "R' U' R U",
  DBL: "L U L' U'",
};

/** The U-corner slot directly above each D-corner */
const U_SLOT_ABOVE: Record<string, string> = {
  DFR: 'UFR', DFL: 'UFL', DBR: 'UBR', DBL: 'UBL',
};

/**
 * Phase 2: Solve D-layer corners.
 * Positions each corner above its slot in the U layer, then inserts using
 * sexy-move style algorithms that preserve the D cross.
 */
export function solveDCorners(solver: Solver): void {
  const targets = ['DFR', 'DFL', 'DBR', 'DBL'];
  const MAX_PASSES = 8;

  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let allSolved = true;
    for (const target of targets) {
      if (solver.isCornerSolved(target)) continue;
      allSolved = false;
      solveCorner(solver, target);
    }
    if (allSolved) break;
  }
}

function solveCorner(solver: Solver, targetSlot: string): void {
  const slot = CORNERS[targetSlot];
  const [dFace, face1, face2] = slot.faces;
  const uAbove = U_SLOT_ABOVE[targetSlot];
  const insertAlg = CORNER_INSERT[targetSlot];

  const found = solver.findCorner(dFace, face1, face2);
  if (!found) return;
  let [currentSlot] = found;

  if (currentSlot.startsWith('D')) {
    const pushAlg = CORNER_INSERT[currentSlot];
    if (pushAlg) solver.apply(pushAlg);
    const refound = solver.findCorner(dFace, face1, face2);
    if (!refound) return;
    [currentSlot] = refound;
  }

  if (!currentSlot.startsWith('U')) return;

  const uTurns = getUCornerRotation(currentSlot, uAbove);
  if (uTurns) solver.apply(uTurns);

  for (let i = 0; i < 6; i++) {
    if (solver.isCornerSolved(targetSlot)) return;
    solver.apply(insertAlg);

    if (!solver.isCornerSolved(targetSlot)) {
      const refound = solver.findCorner(dFace, face1, face2);
      if (!refound) return;
      const [newSlot] = refound;
      if (newSlot.startsWith('U') && newSlot !== uAbove) {
        const turns = getUCornerRotation(newSlot, uAbove);
        if (turns) solver.apply(turns);
      }
    }
  }
}
