import type { Solver } from '../algorithmSolver';
import {
  EDGES,
  D_EDGE_FOR,
  U_EDGE_FOR,
  RIGHT_OF,
} from '../types';
import { getUEdgeRotation, isMiddleSlot } from './phaseUtils';

/**
 * Phase 1: Solve the D-layer cross.
 * Places 4 edges on the D face with correct orientation.
 */
export function solveDCross(solver: Solver): void {
  const MAX_PASSES = 6;
  const targets = ['F', 'R', 'B', 'L'] as const;

  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let allSolved = true;
    for (const face of targets) {
      const dEdge = D_EDGE_FOR[face];
      if (solver.isEdgeSolved(dEdge)) continue;
      allSolved = false;
      solveCrossEdge(solver, face);
    }
    if (allSolved) break;
  }
}

function solveCrossEdge(solver: Solver, targetFace: string): void {
  const dEdge = D_EDGE_FOR[targetFace];
  const uEdge = U_EDGE_FOR[targetFace];

  const dSlot = EDGES[dEdge];
  const targetD = dSlot.faces[0];
  const targetSide = dSlot.faces[1];

  const found = solver.findEdge(targetD, targetSide);
  if (!found) return;
  let [currentSlot, flipped] = found;

  if (currentSlot === dEdge && !flipped) return;

  if (currentSlot.startsWith('D')) {
    const adjFace = currentSlot.substring(1);
    solver.apply(`${adjFace}2`);
    currentSlot = 'U' + adjFace;
    const refound = solver.findEdge(targetD, targetSide);
    if (!refound) return;
    [currentSlot, flipped] = refound;
  }

  if (isMiddleSlot(currentSlot)) {
    bringMiddleToU(solver, currentSlot);
    const refound = solver.findEdge(targetD, targetSide);
    if (!refound) return;
    [currentSlot, flipped] = refound;
  }

  if (!currentSlot.startsWith('U')) return;

  const uTurns = getUEdgeRotation(currentSlot, uEdge);
  if (uTurns) solver.apply(uTurns);

  const refound2 = solver.findEdge(targetD, targetSide);
  if (!refound2) return;
  [, flipped] = refound2;

  if (!flipped) {
    solver.apply(`${targetFace}2`);
  } else {
    const right = RIGHT_OF[targetFace];
    solver.apply(`U' ${right}' ${targetFace} ${right}`);
  }
}

function bringMiddleToU(solver: Solver, slot: string): void {
  switch (slot) {
    case 'FR': solver.apply('R'); break;
    case 'FL': solver.apply("L'"); break;
    case 'BR': solver.apply("R'"); break;
    case 'BL': solver.apply('L'); break;
  }
}
