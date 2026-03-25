/* eslint-disable @typescript-eslint/no-unused-vars */
import type { Solver } from '../algorithmSolver';
import type { FaceId } from '../types';
import { applyU, snapshotCubies } from './phaseUtils';

/**
 * Phase 4: PLL — Permute Last Layer (Full 21 algorithms)
 *
 * After OLL, the entire U face has the U-color on top.
 * Now we need to permute the U-layer pieces into their correct positions.
 *
 * Based on Andy Klise's PLL guide with all 21 cases.
 */

// ─── PLL Algorithm Definitions ──────────────────────────────────

interface PLLCase {
  name: string;
  algorithm: string;
  /** Pattern signature for detection: [cornerPerm, edgePerm] */
}

const PLL_ALGORITHMS: PLLCase[] = [
  // Edge-only permutations
  { name: 'Ua', algorithm: "R2 U' F B' R2 F' B U' R2" },
  { name: 'Ub', algorithm: "R2 U F B' R2 F' B U R2" },
  { name: 'Z',  algorithm: "M2 U' M2 U' M' U2 M2 U2 M'" },
  { name: 'H',  algorithm: "M2 U' M2 U2 M2 U' M2" },

  // Corner-only permutations
  { name: 'Aa', algorithm: "R' F R' B2 R F' R' B2 R2" },
  { name: 'Ab', algorithm: "R2 B2 R F R' B2 R F' R" },
  { name: 'E',  algorithm: "R B' R' F R B R' F' R B R' F R B' R' F'" },

  // Adjacent corner swaps
  { name: 'T',  algorithm: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  { name: 'Jb', algorithm: "R U R' F' R U R' U' R' F R2 U' R'" },
  { name: 'Ja', algorithm: "R' U2 R U R' U2 L U' R U L'" },
  { name: 'Ra', algorithm: "R U2 R' U2 R B' R' U' R U R B R2 U" },
  { name: 'Rb', algorithm: "R' U2 R U2 R' F R U R' U' R' F' R2 U'" },
  { name: 'F',  algorithm: "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R" },

  // Diagonal corner swaps
  { name: 'V',  algorithm: "R' U R' U' R D' R' D R' U D' R2 U' R2 D R2" },
  { name: 'Y',  algorithm: "F R U' R' U' R U R' F' R U R' U' R' F R F'" },
  { name: 'Na', algorithm: "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'" },
  { name: 'Nb', algorithm: "R' U R' F R F' R U' R' F' U F R U R' U' R" },

  // G-permutations (double spins)
  { name: 'Ga', algorithm: "R2 U R' U R' U' R U' R2 U' D R' U R D'" },
  { name: 'Gb', algorithm: "R' U' R U D' R2 U R' U R U' R U' R2 D" },
  { name: 'Gc', algorithm: "R2 U' R U' R U R' U R2 U D' R U' R' D" },
  { name: 'Gd', algorithm: "R U R' U' D R2 U' R U' R' U R' U R2 D'" },
];

export function solvePLL(solver: Solver): void {
  // Quick check: already solved?
  for (let u = 0; u < 4; u++) {
    if (solver.isSolved()) return;
    solver.apply('U');
  }

  // Detect and apply the PLL case
  const detected = detectPLL(solver);
  if (detected) {
    if (detected.preAUF) solver.apply(detected.preAUF);
    solver.apply(detected.algorithm);
    // Post-AUF
    for (let u = 0; u < 4; u++) {
      if (solver.isSolved()) return;
      solver.apply('U');
    }
    return;
  }

  // Fallback: brute-force try all algorithms with all AUF setups
  bruteForcesPLL(solver);
}

interface PLLDetection {
  preAUF: string;
  algorithm: string;
  name: string;
}

/**
 * Detect the PLL case by reading the side stickers of U-layer pieces.
 *
 * Strategy: for each of the 4 AUF positions, read the pattern and
 * try to match against known PLL signatures.
 */
function detectPLL(solver: Solver): PLLDetection | null {
  const baseCubies = snapshotCubies(solver.cubies);
  const baseMoves = [...solver.moves];

  const aufs = ['', 'U', 'U2', "U'"];

  for (const preAUF of aufs) {
    // Restore and apply pre-AUF
    solver.cubies = snapshotCubies(baseCubies);
    solver.moves = [...baseMoves];
    if (preAUF) solver.apply(preAUF);

    // Read the pattern
    const pattern = readULayerPattern(solver);
    const matched = matchPattern(pattern);

    if (matched) {
      // Verify: apply the algorithm and check if it solves
      const testCubies = snapshotCubies(solver.cubies);
      const testMoves = [...solver.moves];

      solver.apply(matched.algorithm);
      let solved = false;
      for (let u = 0; u < 4; u++) {
        if (solver.isSolved()) { solved = true; break; }
        solver.apply('U');
      }

      if (solved) {
        // Restore to pre-algorithm state and return the detection
        solver.cubies = snapshotCubies(baseCubies);
        solver.moves = [...baseMoves];
        return { preAUF, algorithm: matched.algorithm, name: matched.name };
      }

      // Didn't work — restore and try next
      solver.cubies = snapshotCubies(testCubies);
      solver.moves = [...testMoves];
    }
  }

  // Restore base state
  solver.cubies = snapshotCubies(baseCubies);
  solver.moves = [...baseMoves];
  return null;
}

/** Read the side stickers of all U-layer pieces as face IDs */
interface ULayerPattern {
  // Corner side stickers (reading the non-U stickers)
  // Each corner has 2 side stickers
  UFR: [FaceId, FaceId]; // [front sticker, right sticker]
  UFL: [FaceId, FaceId]; // [front sticker, left sticker]
  UBR: [FaceId, FaceId]; // [back sticker, right sticker]
  UBL: [FaceId, FaceId]; // [back sticker, left sticker]
  // Edge side stickers (the non-U sticker)
  UF: FaceId;
  UR: FaceId;
  UB: FaceId;
  UL: FaceId;
}

function readULayerPattern(solver: Solver): ULayerPattern {
  return {
    UFR: [
      solver.getSticker(2, 2, 2, 'pz') as FaceId,  // front
      solver.getSticker(2, 2, 2, 'px') as FaceId,   // right
    ],
    UFL: [
      solver.getSticker(0, 2, 2, 'pz') as FaceId,  // front
      solver.getSticker(0, 2, 2, 'nx') as FaceId,   // left
    ],
    UBR: [
      solver.getSticker(2, 2, 0, 'nz') as FaceId,  // back
      solver.getSticker(2, 2, 0, 'px') as FaceId,   // right
    ],
    UBL: [
      solver.getSticker(0, 2, 0, 'nz') as FaceId,  // back
      solver.getSticker(0, 2, 0, 'nx') as FaceId,   // left
    ],
    UF: solver.getSticker(1, 2, 2, 'pz') as FaceId,
    UR: solver.getSticker(2, 2, 1, 'px') as FaceId,
    UB: solver.getSticker(1, 2, 0, 'nz') as FaceId,
    UL: solver.getSticker(0, 2, 1, 'nx') as FaceId,
  };
}

/**
 * Match a U-layer pattern to a PLL case.
 *
 * Detection strategy:
 * 1. Analyze corners: how many are in the correct position?
 * 2. Analyze edges: how many are in the correct position?
 * 3. Use the combination to narrow down the PLL case.
 */
function matchPattern(p: ULayerPattern): PLLCase | null {
  // Check which corners are in position (correct face pair, regardless of which sticker is where)
  const cornerCorrect = {
    UFR: hasColors(p.UFR, 'F', 'R'),
    UFL: hasColors(p.UFL, 'F', 'L'),
    UBR: hasColors(p.UBR, 'B', 'R'),
    UBL: hasColors(p.UBL, 'B', 'L'),
  };
  const cornersCorrectCount = Object.values(cornerCorrect).filter(Boolean).length;

  // Check which edges are in position
  const edgeCorrect = {
    UF: p.UF === 'F',
    UR: p.UR === 'R',
    UB: p.UB === 'B',
    UL: p.UL === 'L',
  };
  const edgesCorrectCount = Object.values(edgeCorrect).filter(Boolean).length;

  // ─── All corners correct: edge-only PLL ────────────────────
  if (cornersCorrectCount === 4) {
    if (edgesCorrectCount === 4) return null; // Solved!

    if (edgesCorrectCount === 1) {
      // 3-cycle of edges — Ua or Ub
      // Determine cycle direction
      // Find the one correct edge
      if (edgeCorrect.UB) {
        // UB stays, UF/UR/UL cycle
        // Check: does UF→UR→UL→UF (Ua) or UF→UL→UR→UF (Ub)?
        if (p.UF === 'L' && p.UL === 'R' && p.UR === 'F') {
          return findPLL('Ua');
        } else {
          return findPLL('Ub');
        }
      } else if (edgeCorrect.UF) {
        if (p.UR === 'B' && p.UB === 'L' && p.UL === 'R') {
          return findPLL('Ua');
        } else {
          return findPLL('Ub');
        }
      } else if (edgeCorrect.UR) {
        if (p.UF === 'B' && p.UB === 'L' && p.UL === 'F') {
          return findPLL('Ua');
        } else {
          return findPLL('Ub');
        }
      } else if (edgeCorrect.UL) {
        if (p.UF === 'R' && p.UR === 'B' && p.UB === 'F') {
          return findPLL('Ua');
        } else {
          return findPLL('Ub');
        }
      }
    }

    if (edgesCorrectCount === 0) {
      // Either H or Z perm
      // H: opposite pairs swap (UF↔UB, UL↔UR)
      if (p.UF === 'B' && p.UB === 'F' && p.UL === 'R' && p.UR === 'L') {
        return findPLL('H');
      }
      // Z: adjacent pairs swap
      return findPLL('Z');
    }

    // 2 edges correct: shouldn't happen in valid PLL (it's either 0, 1, or 4)
    return null;
  }

  // ─── No corners correct: corner-only or complex PLL ────────
  if (cornersCorrectCount === 0 && edgesCorrectCount === 4) {
    // Corner-only: Aa, Ab, or E
    // Check if it's a 3-cycle or double swap
    // 3-cycle: one pair of adjacent faces appears on same side somewhere
    return detectCornerOnlyPerm(p);
  }

  // ─── Mixed: both corners and edges need permuting ──────────

  // 2 adjacent corners correct
  if (cornersCorrectCount === 2) {
    return detectAdjacentCornerSwap(p, cornerCorrect, edgeCorrect);
  }

  // 1 corner correct
  if (cornersCorrectCount === 1) {
    return detectOneCornerCorrect(p, cornerCorrect);
  }

  // 0 corners, 0-3 edges correct
  if (cornersCorrectCount === 0) {
    return detectZeroCornersCorrect(p, edgeCorrect);
  }

  return null;
}

function hasColors(pair: [FaceId, FaceId], c1: FaceId, c2: FaceId): boolean {
  return (pair[0] === c1 && pair[1] === c2) || (pair[0] === c2 && pair[1] === c1);
}

function findPLL(name: string): PLLCase | null {
  return PLL_ALGORITHMS.find(a => a.name === name) ?? null;
}

function detectCornerOnlyPerm(p: ULayerPattern): PLLCase | null {
  // All edges correct, corners wrong
  // Check for E-perm: double diagonal swap
  // UFR↔UBL and UFL↔UBR
  if (hasColors(p.UFR, 'B', 'L') && hasColors(p.UBL, 'F', 'R') &&
      hasColors(p.UFL, 'B', 'R') && hasColors(p.UBR, 'F', 'L')) {
    return findPLL('E');
  }

  // 3-cycle: Aa or Ab
  // Aa: counter-clockwise 3-cycle (e.g., UFR→UBR→UBL→UFR)
  // Ab: clockwise 3-cycle

  // Check which corner stays in its pair's position (for a 3-cycle, one corner's colors
  // appear at a position that has correct face pair — already eliminated above)

  // Try to determine direction by checking where UFR's colors went
  const ufrColors = p.UFR;
  if (hasColors(ufrColors, 'B', 'R')) {
    // UFR has BR colors → UFR came from UBR position
    return findPLL('Aa');
  } else if (hasColors(ufrColors, 'B', 'L')) {
    return findPLL('Ab');
  } else if (hasColors(ufrColors, 'F', 'L')) {
    return findPLL('Aa');
  }

  // Default
  return findPLL('Aa');
}

function detectAdjacentCornerSwap(
  p: ULayerPattern,
  cornerCorrect: Record<string, boolean>,
  edgeCorrect: Record<string, boolean>
): PLLCase | null {
  const edgesCorrectCount = Object.values(edgeCorrect).filter(Boolean).length;

  // 2 adjacent corners correct means the other 2 need swapping
  // This covers: T, Jb, Ja, Ra, Rb, F, Ga, Gb, Gc, Gd perms

  // T-perm: 2 adjacent corners correct, 1 edge correct (the one between the 2 correct corners)
  // J-perms: adjacent corner swap + adjacent edge swap

  if (edgesCorrectCount === 1) {
    // Could be T, Ra, Rb
    // T-perm: the correct edge is between the two correct corners
    if (cornerCorrect.UFR && cornerCorrect.UFL && edgeCorrect.UF) {
      // Front face all correct → remaining is back+sides
      return findPLL('T');
    }
    if (cornerCorrect.UBR && cornerCorrect.UBL && edgeCorrect.UB) {
      return findPLL('T');
    }
    if (cornerCorrect.UFR && cornerCorrect.UBR && edgeCorrect.UR) {
      return findPLL('T');
    }
    if (cornerCorrect.UFL && cornerCorrect.UBL && edgeCorrect.UL) {
      return findPLL('T');
    }

    // Ra/Rb: correct edge is NOT between the correct corners
    // Determine which one based on edge cycle direction
    if (cornerCorrect.UFR && cornerCorrect.UBR) return findPLL('Ra');
    if (cornerCorrect.UFL && cornerCorrect.UBL) return findPLL('Rb');
    return findPLL('Ra');
  }

  if (edgesCorrectCount === 0) {
    // G-perms or F-perm
    // G-perms have 3-cycles of edges; F-perm has a different pattern

    // Check for F-perm: adjacent corners swap + specific edge pattern
    // Determine which pair of corners is correct
    if (cornerCorrect.UFR && cornerCorrect.UFL) {
      // Front corners correct, check if back corners are swapped
      if (p.UBR[0] === 'B' && p.UBR[1] === 'L' && p.UBL[0] === 'B' && p.UBL[1] === 'R') {
        return findPLL('F');
      }
      // G-perms
      return detectGPerm(p);
    }
    if (cornerCorrect.UBR && cornerCorrect.UBL) {
      return detectGPerm(p);
    }
    if (cornerCorrect.UFR && cornerCorrect.UBR) {
      return detectGPerm(p);
    }
    if (cornerCorrect.UFL && cornerCorrect.UBL) {
      return detectGPerm(p);
    }

    return findPLL('F');
  }

  // J-perms: 2 corners + 2 edges correct (the pair on same side)
  if (edgesCorrectCount === 2) {
    // Ja or Jb
    if (cornerCorrect.UFR && cornerCorrect.UBR && edgeCorrect.UR) return findPLL('Jb');
    if (cornerCorrect.UFL && cornerCorrect.UBL && edgeCorrect.UL) return findPLL('Ja');
    if (cornerCorrect.UFR && cornerCorrect.UFL && edgeCorrect.UF) return findPLL('Jb');
    if (cornerCorrect.UBR && cornerCorrect.UBL && edgeCorrect.UB) return findPLL('Ja');

    // Check for Ja vs Jb more carefully
    return findPLL('Ja');
  }

  return null;
}

function detectOneCornerCorrect(
  _p: ULayerPattern,
  _cornerCorrect: Record<string, boolean>
): PLLCase | null {
  // 1 corner correct is unusual for standard PLL — but can happen with AUF
  // This might be a G-perm viewed from a different angle
  // Try G-perms
  return findPLL('Ga');
}

function detectZeroCornersCorrect(
  p: ULayerPattern,
  edgeCorrect: Record<string, boolean>
): PLLCase | null {
  const edgesCorrectCount = Object.values(edgeCorrect).filter(Boolean).length;

  if (edgesCorrectCount === 4) {
    return detectCornerOnlyPerm(p);
  }

  // V, Y, Na, Nb (diagonal corner swaps + edge mess)
  // Or could be Aa/Ab/E with edges also wrong (but those are corner-only...)

  // Check for diagonal corner swap pattern
  if (hasColors(p.UFR, 'B', 'L') && hasColors(p.UBL, 'F', 'R')) {
    // UFR↔UBL diagonal
    if (edgesCorrectCount === 0) return findPLL('Na');
    return findPLL('Y');
  }
  if (hasColors(p.UFL, 'B', 'R') && hasColors(p.UBR, 'F', 'L')) {
    // UFL↔UBR diagonal
    if (edgesCorrectCount === 0) return findPLL('Nb');
    return findPLL('Y');
  }

  // V-perm: diagonal corner swap
  if (hasColors(p.UFR, 'F', 'L') || hasColors(p.UFR, 'B', 'L') ||
      hasColors(p.UFR, 'B', 'R')) {
    return findPLL('V');
  }

  // Default: try T-perm as a versatile fallback
  return findPLL('T');
}

function detectGPerm(p: ULayerPattern): PLLCase | null {
  // G-perms involve a 3-cycle of corners AND a 3-cycle of edges
  // Distinguish Ga/Gb/Gc/Gd by the cycle directions
  // This is complex; use a simplified heuristic

  // Check edge cycle direction
  // If UF→UR→UB (clockwise on right side): one set
  // If UF→UL→UB (counterclockwise): other set

  if (p.UF === 'R' || p.UF === 'L') {
    if (p.UF === 'R') return findPLL('Ga');
    return findPLL('Gb');
  }
  if (p.UR === 'F' || p.UR === 'B') {
    if (p.UR === 'F') return findPLL('Gc');
    return findPLL('Gd');
  }

  return findPLL('Ga');
}

// ─── Brute-force fallback ────────────────────────────────────────

/**
 * If pattern detection fails, try every PLL algorithm with every AUF.
 * This guarantees we find the right one (at the cost of being slower).
 */
function bruteForcesPLL(solver: Solver): void {
  const baseCubies = snapshotCubies(solver.cubies);
  const baseMoves = [...solver.moves];

  for (const pllCase of PLL_ALGORITHMS) {
    for (let preAUF = 0; preAUF < 4; preAUF++) {
      solver.cubies = snapshotCubies(baseCubies);
      solver.moves = [...baseMoves];

      applyU(solver, preAUF);
      solver.apply(pllCase.algorithm);

      for (let postAUF = 0; postAUF < 4; postAUF++) {
        if (solver.isSolved()) return;
        solver.apply('U');
      }
    }
  }

  // If nothing works, restore base state
  solver.cubies = snapshotCubies(baseCubies);
  solver.moves = [...baseMoves];
}
