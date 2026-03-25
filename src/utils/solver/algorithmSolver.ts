import type { CubieData } from '../../models/CubeState';
import type { CubeConfig, Dimensions } from '../../models/CubeConfig';
import type { Move } from '../../models/Moves';
import { applyMoveToState } from '../rotationEngine';
import { notationToMoves } from './moveConverter';
import {
  type FaceId,
  type StickerDir,
  FACE_TO_DIR,
  CENTERS,
  EDGES,
  CORNERS,
  gridKey,
  buildCubieIndex,
} from './types';
import { solveDCross } from './phases/dCross';
import { solveF2L } from './phases/f2l';
import { solveOLL } from './phases/oll';
import { solvePLL } from './phases/pll';
import { optimizeMoves } from './phases/moveOptimizer';
// Legacy phases (kept as fallback)
import { solveDCorners } from './phases/dCorners';
import { solveMiddleEdges } from './phases/middleEdges';
import { solveYellowCross } from './phases/yellowCross';
import { solveYellowFace } from './phases/yellowFace';
import { solvePermuteCorners } from './phases/permuteCorners';
import { solvePermuteEdges } from './phases/permuteEdges';

/** Mutable solver context — phases mutate cubies and push to moves */
export class Solver {
  private _cubies: CubieData[] = [];
  private _index: Map<string, CubieData> | null = null;
  dims: Dimensions;
  colorToFace: Map<string, FaceId>;
  moves: string[];

  get cubies(): CubieData[] { return this._cubies; }
  set cubies(value: CubieData[]) { this._cubies = value; this._index = null; }

  constructor(cubies: CubieData[], config: CubeConfig) {
    this.cubies = cubies.map(c => ({ ...c, faceColors: { ...c.faceColors } }));
    this.dims = config.dimensions;
    this.moves = [];

    this.colorToFace = new Map();
    for (const [face, [x, y, z]] of Object.entries(CENTERS)) {
      const cubie = this.getCubieAt(x, y, z)!;
      const dir = FACE_TO_DIR[face as FaceId];
      const color = cubie.faceColors[dir]!;
      this.colorToFace.set(color, face as FaceId);
    }
  }

  /** O(1) cubie lookup by grid position, with lazy index rebuild */
  getCubieAt(x: number, y: number, z: number): CubieData | undefined {
    if (!this._index) this._index = buildCubieIndex(this.cubies);
    return this._index.get(gridKey(x, y, z));
  }

  /** Read which face a sticker at (x,y,z) on direction `dir` belongs to */
  getSticker(x: number, y: number, z: number, dir: StickerDir): FaceId | undefined {
    const cubie = this.getCubieAt(x, y, z);
    const color = cubie?.faceColors[dir];
    return color ? this.colorToFace.get(color) : undefined;
  }

  /** Apply a notation sequence like "R U' F2" — mutates cubies, records moves */
  apply(notation: string): void {
    const tokens = notation.trim().split(/\s+/).filter(Boolean);
    for (const token of tokens) {
      const moveObjs = notationToMoves(token, this.dims);
      for (const move of moveObjs) {
        this.cubies = applyMoveToState(this.cubies, move, this.dims);
      }
      this.moves.push(token);
    }
    this._index = null;
  }

  /** Check if a specific edge slot has the correct piece with correct orientation */
  isEdgeSolved(slotName: string): boolean {
    const slot = EDGES[slotName];
    if (!slot) return false;
    const [x, y, z] = slot.pos;
    return (
      this.getSticker(x, y, z, slot.dirs[0]) === slot.faces[0] &&
      this.getSticker(x, y, z, slot.dirs[1]) === slot.faces[1]
    );
  }

  /** Check if a specific corner slot has the correct piece with correct orientation */
  isCornerSolved(slotName: string): boolean {
    const slot = CORNERS[slotName];
    if (!slot) return false;
    const [x, y, z] = slot.pos;
    return (
      this.getSticker(x, y, z, slot.dirs[0]) === slot.faces[0] &&
      this.getSticker(x, y, z, slot.dirs[1]) === slot.faces[1] &&
      this.getSticker(x, y, z, slot.dirs[2]) === slot.faces[2]
    );
  }

  /** Find which edge slot a piece with colors (c1, c2) currently occupies.
   *  Returns [slotName, flipped] where flipped means the stickers are swapped. */
  findEdge(c1: FaceId, c2: FaceId): [string, boolean] | null {
    for (const [name, slot] of Object.entries(EDGES)) {
      const [x, y, z] = slot.pos;
      const s0 = this.getSticker(x, y, z, slot.dirs[0]);
      const s1 = this.getSticker(x, y, z, slot.dirs[1]);
      if (s0 === c1 && s1 === c2) return [name, false];
      if (s0 === c2 && s1 === c1) return [name, true];
    }
    return null;
  }

  /** Find which corner slot a piece with colors (c1, c2, c3) currently occupies.
   *  Returns [slotName, rotationIndex] where rotation 0 = c1 in first dir, 1 = c1 in second dir, 2 = c1 in third dir */
  findCorner(c1: FaceId, c2: FaceId, c3: FaceId): [string, number] | null {
    const colors = [c1, c2, c3];
    for (const [name, slot] of Object.entries(CORNERS)) {
      const [x, y, z] = slot.pos;
      const stickers = slot.dirs.map(d => this.getSticker(x, y, z, d));
      // Check if same set of colors
      const sorted1 = [...colors].sort().join();
      const sorted2 = [...stickers].sort().join();
      if (sorted1 !== sorted2) continue;
      // Find where c1 is
      const idx = stickers.indexOf(c1);
      if (idx !== -1) return [name, idx];
    }
    return null;
  }

  /** Check if the entire cube is solved */
  isSolved(): boolean {
    for (const name of Object.keys(EDGES)) {
      if (!this.isEdgeSolved(name)) return false;
    }
    for (const name of Object.keys(CORNERS)) {
      if (!this.isCornerSolved(name)) return false;
    }
    return true;
  }
}

/**
 * Generate an algorithmic solution for a 3x3x3 cube using CFOP method.
 * Returns Move[] that will solve the cube from its current state.
 *
 * CFOP phases:
 * 1. Cross — solve D-layer edges
 * 2. F2L — pair and insert corner+edge together (4 slots)
 * 3. OLL — orient last layer (2-look: edges then corners)
 * 4. PLL — permute last layer (full 21 algorithms)
 * 5. Move optimization — cancel/merge redundant moves
 */
export function generateAlgorithmSolution(cubies: CubieData[], config: CubeConfig): Move[] {
  // Try CFOP first, fall back to legacy if it fails
  const cfopResult = tryCFOP(cubies, config);
  if (cfopResult) return cfopResult;

  // Fallback: legacy beginner method
  return legacySolve(cubies, config);
}

function tryCFOP(cubies: CubieData[], config: CubeConfig): Move[] | null {
  const solver = new Solver(cubies, config);
  if (solver.isSolved()) return [];

  try {
    // Phase 1: Cross
    solveDCross(solver);

    // Phase 2: F2L (combined corner+edge pairing)
    solveF2L(solver);

    // Phase 3: OLL (2-look: orient edges, then orient corners)
    solveOLL(solver);

    // Phase 4: PLL (full 21-algorithm recognition)
    solvePLL(solver);

    // Final AUF
    for (let u = 0; u < 4; u++) {
      if (solver.isSolved()) break;
      solver.apply('U');
    }

    if (solver.isSolved()) {
      // Optimize move sequence
      const optimized = optimizeMoves(solver.moves);
      return notationToMoves(optimized.join(' '), solver.dims);
    }
  } catch {
    // CFOP failed — fall through to legacy
  }

  return null;
}

function legacySolve(cubies: CubieData[], config: CubeConfig): Move[] {
  const solver = new Solver(cubies, config);
  if (solver.isSolved()) return [];

  // Phase 1: D cross
  solveDCross(solver);
  // Phase 2: D corners
  solveDCorners(solver);
  // Phase 3: Middle layer edges
  solveMiddleEdges(solver);
  // Phase 4: U cross (orient U edges)
  solveYellowCross(solver);
  // Phase 5: Orient U corners (Sune)
  solveYellowFace(solver);
  // Phase 6: Permute U corners
  solvePermuteCorners(solver);
  // Phase 7: Permute U edges
  solvePermuteEdges(solver);

  // Final AUF
  for (let u = 0; u < 4; u++) {
    if (solver.isSolved()) break;
    solver.apply('U');
  }

  // Optimize even legacy solution
  const optimized = optimizeMoves(solver.moves);
  return notationToMoves(optimized.join(' '), solver.dims);
}
