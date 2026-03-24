import type { Solver } from '../algorithmSolver';
import {
  EDGES,
  D_EDGE_FOR,
  U_EDGE_FOR,
  U_EDGE_CW,
  RIGHT_OF,
} from '../types';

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
      const dEdge = D_EDGE_FOR[face]; // e.g. 'DF'
      if (solver.isEdgeSolved(dEdge)) continue;
      allSolved = false;
      solveCrossEdge(solver, face);
    }
    if (allSolved) break;
  }
}

function solveCrossEdge(solver: Solver, targetFace: string): void {
  const dEdge = D_EDGE_FOR[targetFace]; // e.g. 'DF'
  const uEdge = U_EDGE_FOR[targetFace]; // e.g. 'UF'

  // Find the edge piece that belongs at dEdge
  const dSlot = EDGES[dEdge];
  const targetD = dSlot.faces[0]; // 'D'
  const targetSide = dSlot.faces[1]; // e.g. 'F'

  const found = solver.findEdge(targetD, targetSide);
  if (!found) return;
  let [currentSlot, flipped] = found;

  // If already solved, skip
  if (currentSlot === dEdge && !flipped) return;

  // Step 1: Bring edge to U layer
  if (currentSlot.startsWith('D')) {
    // Edge is in D layer — bring it to U with face2
    const adjFace = currentSlot.substring(1); // 'F','R','B','L'
    solver.apply(`${adjFace}2`);
    // Now the edge is at the corresponding U slot
    currentSlot = 'U' + adjFace;
    // Recalculate flipped state
    const refound = solver.findEdge(targetD, targetSide);
    if (!refound) return;
    [currentSlot, flipped] = refound;
  }

  if (isMiddleEdge(currentSlot)) {
    // Edge is in middle layer — bring to U with a single face turn
    bringMiddleToU(solver, currentSlot, targetD, targetSide);
    const refound = solver.findEdge(targetD, targetSide);
    if (!refound) return;
    [currentSlot, flipped] = refound;
  }

  // Step 2: Edge should now be in U layer
  if (!currentSlot.startsWith('U')) return; // shouldn't happen

  // Step 3: Rotate U to position above target
  const uTurns = getURotation(currentSlot, uEdge);
  if (uTurns) solver.apply(uTurns);

  // Recalculate after U rotation
  const refound2 = solver.findEdge(targetD, targetSide);
  if (!refound2) return;
  [, flipped] = refound2;

  // Step 4: Insert into D
  if (!flipped) {
    // D color is on U face — simple face2 insert
    solver.apply(`${targetFace}2`);
  } else {
    // D color is on the side — flip insert: U' rightNeighbor' target rightNeighbor
    const right = RIGHT_OF[targetFace];
    solver.apply(`U' ${right}' ${targetFace} ${right}`);
  }
}

function isMiddleEdge(slot: string): boolean {
  return slot === 'FR' || slot === 'FL' || slot === 'BR' || slot === 'BL';
}

/**
 * Bring a middle-layer edge to the U layer using a single face turn.
 * Chooses the turn that's least disruptive.
 */
function bringMiddleToU(solver: Solver, slot: string, _dFace: string, _sideFace: string): void {
  // For each middle edge, we have two choices of face turn.
  // Use the one that brings it to a U slot.
  switch (slot) {
    case 'FR': solver.apply('R'); break;  // FR → UR
    case 'FL': solver.apply("L'"); break; // FL → UL
    case 'BR': solver.apply("R'"); break; // BR → UR
    case 'BL': solver.apply('L'); break;  // BL → UL
  }
}

/** Calculate how many U turns to go from one U-edge slot to another */
function getURotation(from: string, to: string): string {
  const fromIdx = U_EDGE_CW.indexOf(from);
  const toIdx = U_EDGE_CW.indexOf(to);
  if (fromIdx === -1 || toIdx === -1) return '';

  const diff = (toIdx - fromIdx + 4) % 4;
  if (diff === 0) return '';
  if (diff === 1) return 'U';
  if (diff === 2) return 'U2';
  return "U'";
}
