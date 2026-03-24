import type { Solver } from '../algorithmSolver';
import { EDGES, U_EDGE_CW } from '../types';
import type { FaceId } from '../types';

/** Middle-layer edge targets with their insert algorithms */
// const MIDDLE_TARGETS = [
//   { slot: 'FR', faces: ['F', 'R'] as [FaceId, FaceId], uSetup: 'UF', insertRight: "U R U' R' U' F' U F" },
//   { slot: 'FL', faces: ['F', 'L'] as [FaceId, FaceId], uSetup: 'UF', insertLeft: "U' L' U L U F U' F'" },
//   { slot: 'BR', faces: ['B', 'R'] as [FaceId, FaceId], uSetup: 'UB', insertRight: "U R U' R' U' B' U B" },
//   { slot: 'BL', faces: ['B', 'L'] as [FaceId, FaceId], uSetup: 'UB', insertLeft: "U' L' U L U B U' B'" },
// ];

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
  let [currentSlot, _flipped] = found;

  // If the edge is in the middle layer but wrong — bump it to U
  if (isMiddleSlot(currentSlot)) {
    bumpMiddleToU(solver, currentSlot);
    const refound = solver.findEdge(face1, face2);
    if (!refound) return;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    [currentSlot, _flipped] = refound;
  }

  // Edge should be in U layer now
  if (!currentSlot.startsWith('U')) return;

  // Determine which face the edge's first color (face1) is on
  const [x, y, z] = EDGES[currentSlot].pos;
  const sticker0 = solver.getSticker(x, y, z, EDGES[currentSlot].dirs[0]); // U-face sticker
  const sticker1 = solver.getSticker(x, y, z, EDGES[currentSlot].dirs[1]); // side sticker

  // The side sticker tells us which center to align with
  const sideColor = sticker1!;
  // The U sticker tells us which direction to insert (left or right)
  const uColor = sticker0!;

  // Rotate U until the side sticker matches its center
  const alignFace = sideColor; // This is already a FaceId
  const targetUSlot = 'U' + alignFace;
  const uTurns = getURotation(currentSlot, targetUSlot);
  if (uTurns) solver.apply(uTurns);

  // Now determine insert direction: does the U sticker match the left or right neighbor?
  // After alignment, the edge is at targetUSlot with side sticker matching the face below.
  // The U-face sticker (uColor) tells us which direction to insert.
  insertMiddleEdge(solver, alignFace, uColor);
}

function insertMiddleEdge(solver: Solver, alignedFace: FaceId, insertDirection: FaceId): void {
  // The edge is above alignedFace. The U-sticker color tells us where it needs to go.
  // If insertDirection is to the RIGHT of alignedFace → right insert
  // If insertDirection is to the LEFT → left insert

  const rightAlg = getRightInsert(alignedFace);
  const leftAlg = getLeftInsert(alignedFace);

  // Determine if insert goes right or left based on the target face
  const rightFace = rightNeighbor(alignedFace);
  const leftFace = leftNeighbor(alignedFace);

  if (insertDirection === rightFace) {
    solver.apply(rightAlg);
  } else if (insertDirection === leftFace) {
    solver.apply(leftAlg);
  }
}

function getRightInsert(face: FaceId): string {
  const r = rightNeighbor(face);
  return `U ${r} U' ${r}' U' ${face}' U ${face}`;
}

function getLeftInsert(face: FaceId): string {
  const l = leftNeighbor(face);
  return `U' ${l}' U ${l} U ${face} U' ${face}'`;
}

function rightNeighbor(face: FaceId): FaceId {
  const map: Record<string, FaceId> = { F: 'R', R: 'B', B: 'L', L: 'F' };
  return map[face]!;
}

function leftNeighbor(face: FaceId): FaceId {
  const map: Record<string, FaceId> = { F: 'L', L: 'B', B: 'R', R: 'F' };
  return map[face]!;
}

function isMiddleSlot(slot: string): boolean {
  return slot === 'FR' || slot === 'FL' || slot === 'BR' || slot === 'BL';
}

function bumpMiddleToU(solver: Solver, slot: string): void {
  // Use an insert algorithm that targets this specific slot, which bumps the current edge to U.
  // getRightInsert(X) targets the X-rightNeighbor slot; getLeftInsert(X) targets the X-leftNeighbor slot.
  const algMap: Record<string, string> = {
    FR: getRightInsert('F'),  // targets FR
    FL: getLeftInsert('F'),   // targets FL
    BR: getLeftInsert('B'),   // targets BR
    BL: getRightInsert('B'),  // targets BL
  };
  const alg = algMap[slot];
  if (alg) solver.apply(alg);
}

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
