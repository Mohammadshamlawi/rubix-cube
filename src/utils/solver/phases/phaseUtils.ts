import type { CubieData } from '../../../models/CubeState';
import type { Solver } from '../algorithmSolver';
import { U_EDGE_CW, U_CORNER_CW } from '../types';

/** Apply N quarter-turns of U to the solver */
export function applyU(solver: Solver, n: number): void {
  const turns = n % 4;
  if (turns === 1) solver.apply('U');
  else if (turns === 2) solver.apply('U2');
  else if (turns === 3) solver.apply("U'");
}

/** Calculate how many U turns to go from one U-edge slot to another */
export function getUEdgeRotation(from: string, to: string): string {
  const fromIdx = U_EDGE_CW.indexOf(from);
  const toIdx = U_EDGE_CW.indexOf(to);
  if (fromIdx === -1 || toIdx === -1) return '';
  const diff = (toIdx - fromIdx + 4) % 4;
  if (diff === 0) return '';
  if (diff === 1) return 'U';
  if (diff === 2) return 'U2';
  return "U'";
}

/** Calculate how many U turns to go from one U-corner slot to another */
export function getUCornerRotation(from: string, to: string): string {
  const fromIdx = U_CORNER_CW.indexOf(from);
  const toIdx = U_CORNER_CW.indexOf(to);
  if (fromIdx === -1 || toIdx === -1) return '';
  const diff = (toIdx - fromIdx + 4) % 4;
  if (diff === 0) return '';
  if (diff === 1) return 'U';
  if (diff === 2) return 'U2';
  return "U'";
}

/** Sexy-move insert/extract algorithms per D-corner slot (preserves D cross) */
export const CORNER_SEXY_MOVES: Record<string, string> = {
  DFR: "R U R' U'",
  DFL: "L' U' L U",
  DBR: "R' U' R U",
  DBL: "L U L' U'",
};

/** Check if a slot name refers to a middle-layer edge */
export function isMiddleSlot(slot: string): boolean {
  return slot === 'FR' || slot === 'FL' || slot === 'BR' || slot === 'BL';
}

/** Deep-copy a cubies array (preserves gridPosition and faceColors) */
export function snapshotCubies(cubies: CubieData[]): CubieData[] {
  return cubies.map(c => ({ ...c, gridPosition: { ...c.gridPosition }, faceColors: { ...c.faceColors } }));
}

export interface SolverSnapshot {
  cubies: CubieData[];
  moves: string[];
}

/** Save a full solver snapshot (cubies + moves) */
export function saveSolver(solver: Solver): SolverSnapshot {
  return {
    cubies: snapshotCubies(solver.cubies),
    moves: [...solver.moves],
  };
}

/** Restore a solver from a snapshot */
export function restoreSolver(solver: Solver, snap: SolverSnapshot): void {
  solver.cubies = snapshotCubies(snap.cubies);
  solver.moves = [...snap.moves];
}
