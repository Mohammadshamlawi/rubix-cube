import type { Solver } from '../algorithmSolver';
import { EDGES } from '../types';

/**
 * Phase 4: Orient U-layer edges to form the U cross.
 * Uses the algorithm F R U R' U' F' to flip edges.
 */
export function solveYellowCross(solver: Solver): void {
  const MAX_ITER = 10;

  for (let iter = 0; iter < MAX_ITER; iter++) {
    const pattern = getUEdgePattern(solver);

    if (pattern === 'cross') return; // done

    if (pattern === 'line') {
      // Horizontal line: ensure it's horizontal (left-right), then apply algorithm
      orientLine(solver);
      solver.apply("F R U R' U' F'");
    } else if (pattern === 'L') {
      // L-shape: orient so L is in back-left, then apply algorithm
      orientL(solver);
      solver.apply("F R U R' U' F'");
    } else {
      // Dot: apply algorithm (will create L or line)
      solver.apply("F R U R' U' F'");
    }
  }
}

type CrossPattern = 'cross' | 'line' | 'L' | 'dot';

function getUEdgePattern(solver: Solver): CrossPattern {
  // Check which U-edge positions have U color on the U face
  const uf = isUOnTop(solver, 'UF');
  const ur = isUOnTop(solver, 'UR');
  const ub = isUOnTop(solver, 'UB');
  const ul = isUOnTop(solver, 'UL');

  const count = [uf, ur, ub, ul].filter(Boolean).length;
  if (count === 4) return 'cross';
  if (count === 0) return 'dot';
  if (count === 2) {
    // Line: opposite edges, L: adjacent edges
    if ((uf && ub) || (ul && ur)) return 'line';
    return 'L';
  }
  // count === 1 or 3 shouldn't happen in a valid cube state, treat as dot
  return 'dot';
}

function isUOnTop(solver: Solver, edgeSlot: string): boolean {
  const slot = EDGES[edgeSlot];
  const [x, y, z] = slot.pos;
  return solver.getSticker(x, y, z, 'py') === 'U';
}

/**
 * Orient the line so it's horizontal (UL-UR have U color on top).
 * If the line is vertical (UF-UB), rotate U once to make it horizontal.
 */
function orientLine(solver: Solver): void {
  // If UF and UB are the ones with U on top, it's a vertical line → rotate U
  if (isUOnTop(solver, 'UF') && isUOnTop(solver, 'UB')) {
    solver.apply('U');
  }
  // Now UL and UR should have U on top (horizontal line)
}

/**
 * Orient the L-shape so the two U-colored edges are at UB and UL
 * (the algorithm expects the L in the back-left position).
 */
function orientL(solver: Solver): void {
  const uf = isUOnTop(solver, 'UF');
  const ur = isUOnTop(solver, 'UR');
  const ub = isUOnTop(solver, 'UB');
  const ul = isUOnTop(solver, 'UL');

  // We need UB and UL to have U on top
  if (ub && ul) return; // already correct
  if (ul && uf) { solver.apply("U'"); return; }
  if (uf && ur) { solver.apply('U2'); return; }
  if (ur && ub) { solver.apply('U'); return; }
}
