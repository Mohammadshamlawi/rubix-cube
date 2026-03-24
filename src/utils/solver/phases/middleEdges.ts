import type { Solver } from '../algorithmSolver';
import { EDGES, RIGHT_OF, LEFT_OF } from '../types';
import type { FaceId } from '../types';
import { getUEdgeRotation, isMiddleSlot } from './phaseUtils';

/**
 * Phase 3: Solve the middle-layer edges.
 * Uses the standard right and left insert algorithms.
 */
export function solveMiddleEdges(solver: Solver): void {
  const targets = ['FR', 'FL', 'BR', 'BL'];
  const MAX_ITER = 30;

  for (let iter = 0; iter < MAX_ITER; iter++) {
    let allSolved = true;
    for (const target of targets) {
      if (solver.isEdgeSolved(target)) continue;
      allSolved = false;
      solveMiddleEdge(solver, target);
      break; // restart after each change
    }
    if (allSolved) break;
  }
}

function solveMiddleEdge(solver: Solver, targetSlot: string): void {
  const slot = EDGES[targetSlot];
  const face1 = slot.faces[0] as FaceId;
  const face2 = slot.faces[1] as FaceId;

  const found = solver.findEdge(face1, face2);
  if (!found) return;
  let [currentSlot] = found;

  if (isMiddleSlot(currentSlot)) {
    bumpMiddleToU(solver, currentSlot);
    const refound = solver.findEdge(face1, face2);
    if (!refound) return;
    [currentSlot] = refound;
  }

  if (!currentSlot.startsWith('U')) return;

  const [x, y, z] = EDGES[currentSlot].pos;
  const sticker1 = solver.getSticker(x, y, z, EDGES[currentSlot].dirs[1])!;
  const uColor = solver.getSticker(x, y, z, EDGES[currentSlot].dirs[0])!;

  const targetUSlot = 'U' + sticker1;
  const uTurns = getUEdgeRotation(currentSlot, targetUSlot);
  if (uTurns) solver.apply(uTurns);

  insertMiddleEdge(solver, sticker1, uColor);
}

function insertMiddleEdge(solver: Solver, alignedFace: FaceId, insertDirection: FaceId): void {
  const rightFace = RIGHT_OF[alignedFace];
  const leftFace = LEFT_OF[alignedFace];

  if (insertDirection === rightFace) {
    solver.apply(getRightInsert(alignedFace));
  } else if (insertDirection === leftFace) {
    solver.apply(getLeftInsert(alignedFace));
  }
}

function getRightInsert(face: FaceId): string {
  const r = RIGHT_OF[face];
  return `U ${r} U' ${r}' U' ${face}' U ${face}`;
}

function getLeftInsert(face: FaceId): string {
  const l = LEFT_OF[face];
  return `U' ${l}' U ${l} U ${face} U' ${face}'`;
}

function bumpMiddleToU(solver: Solver, slot: string): void {
  const algMap: Record<string, string> = {
    FR: getRightInsert('F'),
    FL: getLeftInsert('F'),
    BR: getLeftInsert('B'),
    BL: getRightInsert('B'),
  };
  const alg = algMap[slot];
  if (alg) solver.apply(alg);
}
