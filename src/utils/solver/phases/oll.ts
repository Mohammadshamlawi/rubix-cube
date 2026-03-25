import type { Solver } from '../algorithmSolver';
import { CORNERS, EDGES } from '../types';
import { applyU, snapshotCubies } from './phaseUtils';

/**
 * Phase 3: OLL — Orient Last Layer (2-Look)
 *
 * Step 1: Orient edges to form the U cross
 * Step 2: Orient corners so all U stickers face up
 *
 * Based on Andy Klise's 2-Look OLL algorithms.
 * Much more efficient than the previous brute-force Sune approach.
 */

export function solveOLL(solver: Solver): void {
  solveOLLEdges(solver);
  solveOLLCorners(solver);
}

// ─── Step 1: Orient Edges (form the cross) ────────────────────────

type EdgePattern = 'cross' | 'line' | 'L' | 'dot';

/**
 * Orient U-layer edges. Uses proper algorithm selection:
 * - Line: F (R U R' U') F'  (with line horizontal)
 * - L-shape: F U (R U' R') F'  (with L at back-left)
 * - Dot: apply line alg → creates L or line → apply again
 */
function solveOLLEdges(solver: Solver): void {
  const MAX_ITER = 4; // Should need at most 2 iterations (dot→L/line→cross)

  for (let iter = 0; iter < MAX_ITER; iter++) {
    const pattern = getEdgePattern(solver);
    if (pattern === 'cross') return;

    if (pattern === 'line') {
      orientLineHorizontal(solver);
      solver.apply("F R U R' U' F'");
    } else if (pattern === 'L') {
      orientLBackLeft(solver);
      solver.apply("F U R U' R' F'");
    } else {
      // Dot: use the line algorithm first (creates L or line)
      solver.apply("F R U R' U' F'");
    }
  }
}

function getEdgePattern(solver: Solver): EdgePattern {
  const uf = isUOnTop(solver, 'UF');
  const ur = isUOnTop(solver, 'UR');
  const ub = isUOnTop(solver, 'UB');
  const ul = isUOnTop(solver, 'UL');

  const count = [uf, ur, ub, ul].filter(Boolean).length;
  if (count === 4) return 'cross';
  if (count === 0) return 'dot';
  if (count === 2) {
    if ((uf && ub) || (ul && ur)) return 'line';
    return 'L';
  }
  return 'dot'; // shouldn't happen on valid cube
}

function isUOnTop(solver: Solver, edgeSlot: string): boolean {
  const slot = EDGES[edgeSlot];
  const [x, y, z] = slot.pos;
  return solver.getSticker(x, y, z, 'py') === 'U';
}

/** Orient line to be horizontal (UL and UR have U on top) */
function orientLineHorizontal(solver: Solver): void {
  if (isUOnTop(solver, 'UF') && isUOnTop(solver, 'UB')) {
    solver.apply('U');
  }
}

/** Orient L-shape so the two oriented edges are at UB and UL */
function orientLBackLeft(solver: Solver): void {
  const uf = isUOnTop(solver, 'UF');
  const ur = isUOnTop(solver, 'UR');
  const ub = isUOnTop(solver, 'UB');
  const ul = isUOnTop(solver, 'UL');

  if (ub && ul) return;
  if (ul && uf) { solver.apply("U'"); return; }
  if (uf && ur) { solver.apply('U2'); return; }
  if (ur && ub) { solver.apply('U'); return; }
}

// ─── Step 2: Orient Corners ───────────────────────────────────────

const SUNE = "R U R' U R U2 R'";
const ANTI_SUNE = "R U2 R' U' R U' R'";
const CAR = "R U2 R2 U' R2 U' R2 U2 R";
const BOWTIE = "R U R' U R U' R' U R U2 R'";
const HEADLIGHTS_2 = "F R U R' U' R U R' U' F'";
const CHAMELEON = "R U2 R' U' R U R' U' R U' R'";
const HEADLIGHTS_0 = "R2 D R' U2 R D' R' U2 R'";
const BRUNO = "R' F R B' R' F' R B";

function countOrientedCorners(solver: Solver): number {
  return ['UFR', 'UFL', 'UBR', 'UBL'].filter(n => {
    const [x, y, z] = CORNERS[n].pos;
    return solver.getSticker(x, y, z, 'py') === 'U';
  }).length;
}

/**
 * Orient U-layer corners using snapshot-based search.
 *
 * For each AUF setup × each OLL algorithm, try the combination and pick
 * the one that orients the most corners. This is more robust than
 * pattern detection which is error-prone with AUF setup calculations.
 */
function solveOLLCorners(solver: Solver): void {
  const MAX_ITER = 8;
  const algs = [SUNE, ANTI_SUNE, CAR, BOWTIE, HEADLIGHTS_2, CHAMELEON, HEADLIGHTS_0, BRUNO];

  for (let iter = 0; iter < MAX_ITER; iter++) {
    const count = countOrientedCorners(solver);
    if (count === 4) return;

    const baseCubies = snapshotCubies(solver.cubies);
    const baseMoves = [...solver.moves];

    let bestCount = count;
    let bestSetup = 0;
    let bestAlg = SUNE;

    for (const alg of algs) {
      for (let u = 0; u < 4; u++) {
        solver.cubies = snapshotCubies(baseCubies);
        solver.moves = [...baseMoves];
        applyU(solver, u);
        solver.apply(alg);
        const newCount = countOrientedCorners(solver);

        if (newCount === 4) {
          // Perfect — keep this and return
          return;
        }
        // Prefer more oriented, but avoid staying at same count
        if (newCount > bestCount || (newCount > count && newCount === bestCount)) {
          bestCount = newCount;
          bestSetup = u;
          bestAlg = alg;
        }
      }
    }

    // Apply the best option found
    solver.cubies = snapshotCubies(baseCubies);
    solver.moves = [...baseMoves];
    applyU(solver, bestSetup);
    solver.apply(bestAlg);
  }
}

// Old detection functions removed — snapshot-based search is more robust.
