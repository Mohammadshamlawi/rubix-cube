import type { Solver } from '../algorithmSolver';
import type { FaceId } from '../types';
import { CORNERS, EDGES, RIGHT_OF, LEFT_OF } from '../types';
import { isMiddleSlot } from './phaseUtils';

/**
 * Phase 2: F2L — First Two Layers (Combined)
 *
 * Solves each corner-edge pair together. All algorithms are written for the
 * FR slot and mirrored for FL/BR/BL using geometric transformations.
 */

// ─── Slot definitions ───────────────────────────────────────────

interface F2LSlot {
  corner: string;
  edge: string;
  faces: [FaceId, FaceId];
  slotId: 'FR' | 'FL' | 'BR' | 'BL';
}

const F2L_SLOTS: F2LSlot[] = [
  { corner: 'DFR', edge: 'FR', faces: ['F', 'R'], slotId: 'FR' },
  { corner: 'DFL', edge: 'FL', faces: ['F', 'L'], slotId: 'FL' },
  { corner: 'DBR', edge: 'BR', faces: ['B', 'R'], slotId: 'BR' },
  { corner: 'DBL', edge: 'BL', faces: ['B', 'L'], slotId: 'BL' },
];

// ─── Algorithm mirroring ────────────────────────────────────────

/**
 * Mirror a single move token across the L-R axis.
 * R↔L with prime swap, U/F/B/D get prime swapped.
 */
function mirrorLR(token: string): string {
  const base = token.replace(/[2']/g, '');
  const prime = token.includes("'");
  const double = token.includes('2');

  if (double) {
    if (base === 'R') return 'L2';
    if (base === 'L') return 'R2';
    return token; // U2, F2, B2, D2 unchanged in LR mirror
  }
  switch (base) {
    case 'R': return prime ? 'L' : "L'";
    case 'L': return prime ? 'R' : "R'";
    case 'U': return prime ? 'U' : "U'";
    case 'D': return prime ? 'D' : "D'";
    case 'F': return prime ? 'F' : "F'";
    case 'B': return prime ? 'B' : "B'";
    default: return token;
  }
}

/**
 * Mirror a single move token across the F-B axis.
 * F↔B with prime swap, R/L/U/D get prime swapped.
 */
function mirrorFB(token: string): string {
  const base = token.replace(/[2']/g, '');
  const prime = token.includes("'");
  const double = token.includes('2');

  if (double) {
    if (base === 'F') return 'B2';
    if (base === 'B') return 'F2';
    return token;
  }
  switch (base) {
    case 'F': return prime ? 'B' : "B'";
    case 'B': return prime ? 'F' : "F'";
    case 'R': return prime ? 'R' : "R'";
    case 'L': return prime ? 'L' : "L'";
    case 'U': return prime ? 'U' : "U'";
    case 'D': return prime ? 'D' : "D'";
    default: return token;
  }
}

/**
 * Adapt an FR-slot algorithm for any of the 4 F2L slots.
 * - FR: unchanged
 * - FL: mirror left-right
 * - BR: mirror front-back
 * - BL: mirror both (LR then FB)
 */
function adaptAlg(frAlg: string, slot: 'FR' | 'FL' | 'BR' | 'BL'): string {
  if (slot === 'FR') return frAlg;
  const tokens = frAlg.trim().split(/\s+/);
  switch (slot) {
    case 'FL': return tokens.map(mirrorLR).join(' ');
    case 'BR': return tokens.map(mirrorFB).join(' ');
    case 'BL': return tokens.map(t => mirrorFB(mirrorLR(t))).join(' ');
  }
}

// ─── Corner extraction algorithms (per D-slot) ─────────────────

const CORNER_EXTRACT: Record<string, string> = {
  DFR: "R U R' U'",
  DFL: "L' U' L U",
  DBR: "R' U' R U",
  DBL: "L U L' U'",
};

// ─── Edge extraction from middle layer ──────────────────────────

function extractEdgeFromMiddle(solver: Solver, slot: string): void {
  // Use the beginner right/left insert to pop the edge out to U layer
  const slotDef = EDGES[slot];
  const face1 = slotDef.faces[0] as FaceId;
  const face2 = slotDef.faces[1] as FaceId;
  const r = RIGHT_OF[face1];

  if (face2 === r) {
    solver.apply(`U ${face2} U' ${face2}' U' ${face1}' U ${face1}`);
  } else {
    solver.apply(`U' ${face2}' U ${face2} U ${face1} U' ${face1}'`);
  }
}

// ─── F2L case algorithms (all written for FR slot) ──────────────
// Verified empirically: each (cornerRot, edgePos, edgeFlip) → algorithm.
// cornerRot: 0=D on py(top), 1=D on dirs[1](front for UFR), 2=D on dirs[2](right for UFR)
// edgePos: relative to slot (right=UR, front=UF, left=UL, back=UB for FR)
// edgeFlip: false=normal, true=colors swapped

/** rot=1: D-color on dirs[1] face of corner (front face for FR/UFR) */
const FR_ROT1: Record<string, string> = {
  'right_false':  "U R U' R'",                   // edge at UR, not flipped
  'right_true':   "U' R U2 R' U F' U' F",        // edge at UR, flipped
  'front_false':  "U2 R U' R' U' F' U F",        // edge at UF, not flipped (reposition)
  'front_true':   "U F' U F U' F' U' F",          // edge at UF, flipped
  'left_false':   "U' R U2 R' U2 R U' R'",       // edge at UL, not flipped
  'left_true':    "F' U' F",                       // edge at UL, flipped
  'back_false':   "U' R U R' U2 R U' R'",        // edge at UB, not flipped
  'back_true':    "U F' U' F U' F' U' F",         // edge at UB, flipped
};

/** rot=2: D-color on dirs[2] face of corner (right face for FR/UFR) */
const FR_ROT2: Record<string, string> = {
  'right_false':  "U' R U' R' U R U R'",          // edge at UR, not flipped
  'right_true':   "U2 F' U F U R U' R'",          // edge at UR, flipped (reposition)
  'front_false':  "U F' U2 F U' R U R'",          // edge at UF, not flipped
  'front_true':   "U' F' U F",                     // edge at UF, flipped
  'left_false':   "U' R U R' U R U R'",           // edge at UL, not flipped
  'left_true':    "U F' U' F U2 F' U F",          // edge at UL, flipped
  'back_false':   "R U R'",                        // edge at UB, not flipped
  'back_true':    "U F' U2 F U2 F' U F",          // edge at UB, flipped
};

/** rot=0: D-color on top (py) of corner */
const FR_ROT0: Record<string, string> = {
  'right_false':  "R U2 R' U' R U R'",            // edge at UR, not flipped
  'right_true':   "U2 R U' R' U' F' U F",         // edge at UR, flipped
  'front_false':  "U2 F' U F U R U' R'",          // edge at UF, not flipped
  'front_true':   "F' U2 F U F' U' F",            // edge at UF, flipped
  'left_false':   "U' R U2 R' U2 R U' R'",       // edge at UL, not flipped (reposition first)
  'left_true':    "U F' U2 F U2 F' U F",          // edge at UL, flipped
  'back_false':   "U' R U R' U2 R U' R'",        // edge at UB, not flipped
  'back_true':    "U F' U' F U2 F' U F",          // edge at UB, flipped
};

// ─── Main F2L solver ────────────────────────────────────────────

export function solveF2L(solver: Solver): void {
  const MAX_PASSES = 16;
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let allSolved = true;
    for (const slot of F2L_SLOTS) {
      if (solver.isCornerSolved(slot.corner) && solver.isEdgeSolved(slot.edge)) continue;
      allSolved = false;
      solveF2LSlot(solver, slot);
      break; // restart after each slot to avoid conflicts
    }
    if (allSolved) return;
  }
}

function solveF2LSlot(solver: Solver, slot: F2LSlot): void {
  const cornerSlot = CORNERS[slot.corner];
  const edgeSlot = EDGES[slot.edge];
  const cD = cornerSlot.faces[0] as FaceId;
  const cF1 = cornerSlot.faces[1] as FaceId;
  const cF2 = cornerSlot.faces[2] as FaceId;
  const eF1 = edgeSlot.faces[0] as FaceId;
  const eF2 = edgeSlot.faces[1] as FaceId;

  const cornerFound = solver.findCorner(cD, cF1, cF2);
  const edgeFound = solver.findEdge(eF1, eF2);
  if (!cornerFound || !edgeFound) return;

  let [cornerPos] = cornerFound;
  let [edgePos] = edgeFound;

  // Extract corner from D layer if needed
  if (cornerPos.startsWith('D')) {
    solver.apply(CORNER_EXTRACT[cornerPos]);
    const cf = solver.findCorner(cD, cF1, cF2);
    if (!cf) return;
    [cornerPos] = cf;
  }

  // Extract edge from middle layer if needed
  const ef1 = solver.findEdge(eF1, eF2);
  if (ef1) [edgePos] = ef1;
  if (isMiddleSlot(edgePos)) {
    extractEdgeFromMiddle(solver, edgePos);
    const ef = solver.findEdge(eF1, eF2);
    if (!ef) return;
    [edgePos] = ef;
  }

  // Re-find after extractions
  const cf2 = solver.findCorner(cD, cF1, cF2);
  const ef2 = solver.findEdge(eF1, eF2);
  if (!cf2 || !ef2) return;
  [cornerPos] = cf2;
  [edgePos] = ef2;

  // Both in U layer → insert pair
  if (cornerPos.startsWith('U') && edgePos.startsWith('U')) {
    insertF2LPair(solver, slot, cD, cF1, cF2, eF1, eF2);
    return;
  }

  // Still stuck → fallback to separate insertion
  fallbackInsert(solver, slot, cD, cF1, cF2, eF1, eF2);
}

// ─── F2L pair insertion ─────────────────────────────────────────

function insertF2LPair(
  solver: Solver, slot: F2LSlot,
  cD: FaceId, cF1: FaceId, cF2: FaceId,
  eF1: FaceId, eF2: FaceId
): void {
  const [face1, face2] = slot.faces;
  const uCornerAbove = 'U' + slot.corner.substring(1);

  const cornerFound = solver.findCorner(cD, cF1, cF2);
  if (!cornerFound || !cornerFound[0].startsWith('U')) {
    fallbackInsert(solver, slot, cD, cF1, cF2, eF1, eF2);
    return;
  }

  // Align corner above its target slot
  alignCornerAboveSlot(solver, cornerFound[0], uCornerAbove);

  // Re-read after alignment
  const cf = solver.findCorner(cD, cF1, cF2);
  const ef = solver.findEdge(eF1, eF2);
  if (!cf || !ef) { fallbackInsert(solver, slot, cD, cF1, cF2, eF1, eF2); return; }

  const [, cornerRot] = cf;
  const [edgePos] = ef;

  if (!edgePos.startsWith('U')) {
    fallbackInsert(solver, slot, cD, cF1, cF2, eF1, eF2);
    return;
  }

  // Edge position relative to slot
  const edgeAboveFront = 'U' + face1;
  const edgeAboveRight = 'U' + face2;
  const edgeAboveBack = 'U' + (RIGHT_OF[face2] as FaceId);
  const edgeAboveLeft = 'U' + (LEFT_OF[face1] as FaceId);

  // Select the FR-slot algorithm based on (cornerRot, edgeRelativePos, edgeFlipped)
  const table = cornerRot === 0 ? FR_ROT0 : cornerRot === 1 ? FR_ROT1 : FR_ROT2;

  // Determine edge position relative to slot
  let relPos: string;
  if (edgePos === edgeAboveRight) relPos = 'right';
  else if (edgePos === edgeAboveFront) relPos = 'front';
  else if (edgePos === edgeAboveLeft) relPos = 'left';
  else if (edgePos === edgeAboveBack) relPos = 'back';
  else { fallbackInsert(solver, slot, cD, cF1, cF2, eF1, eF2); return; }

  // Determine if edge is flipped: flip=false means eF2 on side, eF1 on top
  const edgeSlotDef = EDGES[edgePos];
  const [ex2, ey2, ez2] = edgeSlotDef.pos;
  const sideColor = solver.getSticker(ex2, ey2, ez2, edgeSlotDef.dirs[1]);
  const isFlipped = sideColor === eF1; // eF1 on side = flipped

  const key = `${relPos}_${isFlipped}`;
  const frAlg = table[key];

  if (frAlg) {
    solver.apply(adaptAlg(frAlg, slot.slotId));
  } else {
    fallbackInsert(solver, slot, cD, cF1, cF2, eF1, eF2);
  }
}

// ─── Helpers ────────────────────────────────────────────────────

function alignCornerAboveSlot(solver: Solver, current: string, target: string): void {
  const order = ['UFR', 'UFL', 'UBL', 'UBR'];
  const fromIdx = order.indexOf(current);
  const toIdx = order.indexOf(target);
  if (fromIdx === -1 || toIdx === -1) return;
  const diff = (toIdx - fromIdx + 4) % 4;
  if (diff === 1) solver.apply('U');
  else if (diff === 2) solver.apply('U2');
  else if (diff === 3) solver.apply("U'");
}

// ─── Fallback: separate corner + edge insertion ─────────────────

function fallbackInsert(
  solver: Solver, slot: F2LSlot,
  cD: FaceId, cF1: FaceId, cF2: FaceId,
  eF1: FaceId, eF2: FaceId
): void {
  const uCornerAbove = 'U' + slot.corner.substring(1);

  // Insert corner using slot-specific sexy moves
  for (let attempt = 0; attempt < 8; attempt++) {
    if (solver.isCornerSolved(slot.corner)) break;
    const cf = solver.findCorner(cD, cF1, cF2);
    if (!cf) return;
    const [cPos] = cf;

    if (cPos.startsWith('D')) {
      solver.apply(CORNER_EXTRACT[cPos]);
      continue;
    }
    if (cPos.startsWith('U')) {
      alignCornerAboveSlot(solver, cPos, uCornerAbove);
      solver.apply(CORNER_EXTRACT[slot.corner]);
    }
  }

  // Insert edge using correct right/left algorithms
  for (let attempt = 0; attempt < 8; attempt++) {
    if (solver.isEdgeSolved(slot.edge)) break;
    const ef = solver.findEdge(eF1, eF2);
    if (!ef) return;
    let [ePos] = ef;

    if (isMiddleSlot(ePos)) {
      extractEdgeFromMiddle(solver, ePos);
      const refound = solver.findEdge(eF1, eF2);
      if (!refound) return;
      [ePos] = refound;
    }
    if (!ePos.startsWith('U')) continue;

    const eSlot = EDGES[ePos];
    const [ex, ey, ez] = eSlot.pos;
    const sideFace = solver.getSticker(ex, ey, ez, eSlot.dirs[1])! as FaceId;

    // Align edge above its color face
    const targetUSlot = 'U' + sideFace;
    const uOrder = ['UF', 'UL', 'UB', 'UR'];
    const fi = uOrder.indexOf(ePos);
    const ti = uOrder.indexOf(targetUSlot);
    if (fi !== -1 && ti !== -1) {
      const d = (ti - fi + 4) % 4;
      if (d === 1) solver.apply('U');
      else if (d === 2) solver.apply('U2');
      else if (d === 3) solver.apply("U'");
    }

    // Re-read
    const ef2 = solver.findEdge(eF1, eF2);
    if (!ef2) return;
    const [ePos2] = ef2;
    if (!ePos2.startsWith('U')) continue;

    const eSlot2 = EDGES[ePos2];
    const [ex2, ey2, ez2] = eSlot2.pos;
    const side2 = solver.getSticker(ex2, ey2, ez2, eSlot2.dirs[1])! as FaceId;
    const top2 = solver.getSticker(ex2, ey2, ez2, 'py')! as FaceId;

    const rightOf = RIGHT_OF[side2];
    const leftOf = LEFT_OF[side2];

    if (top2 === rightOf) {
      // Right insert
      solver.apply(`U ${rightOf} U' ${rightOf}' U' ${side2}' U ${side2}`);
    } else if (top2 === leftOf) {
      // Left insert
      solver.apply(`U' ${leftOf}' U ${leftOf} U ${side2} U' ${side2}'`);
    }
  }
}
