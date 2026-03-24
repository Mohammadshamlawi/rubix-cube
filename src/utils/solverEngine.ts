import type { CubeConfig, Dimensions } from '../models/CubeConfig';
import type { CubieData } from '../models/CubeState';
import type { Move } from '../models/Moves';
import { invertMove } from '../models/Moves';
import { generateAlgorithmSolution } from './solver/algorithmSolver';

export function generateHistorySolution(moveHistory: Move[]): Move[] {
  return [...moveHistory].reverse().map(invertMove);
}

export function generateAlgorithmSolutionFromState(
  cubies: CubieData[],
  config: CubeConfig,
): Move[] {
  return generateAlgorithmSolution(cubies, config);
}

interface FaceNotation {
  label: string;
  cwDir: number;
}

// Derived from faceToMove() conventions in Moves.ts
const OUTER_FACES: Record<string, FaceNotation> = {
  'x-max': { label: 'R', cwDir: -1 },
  'x-0':   { label: 'L', cwDir: 1 },
  'y-max': { label: 'U', cwDir: -1 },
  'y-0':   { label: 'D', cwDir: 1 },
  'z-max': { label: 'F', cwDir: -1 },
  'z-0':   { label: 'B', cwDir: 1 },
};

// 3x3 middle slices follow the negative-face convention (L, D, B)
const MIDDLE_SLICES: Record<string, FaceNotation> = {
  x: { label: 'M', cwDir: 1 },
  y: { label: 'E', cwDir: 1 },
  z: { label: 'S', cwDir: -1 },
};

function formatNotation(label: string, cwDir: number, direction: number): string {
  return direction === cwDir ? label : `${label}'`;
}

export function moveToNotation(move: Move, dimensions: Dimensions): string {
  const { axis, layerIndex, direction } = move;
  const maxIndex = dimensions[axis] - 1;

  if (layerIndex === maxIndex || layerIndex === 0) {
    const face = OUTER_FACES[`${axis}-${layerIndex === maxIndex ? 'max' : '0'}`];
    return formatNotation(face.label, face.cwDir, direction);
  }

  if (maxIndex === 2 && MIDDLE_SLICES[axis]) {
    const mid = MIDDLE_SLICES[axis];
    return formatNotation(mid.label, mid.cwDir, direction);
  }

  // Larger cubes: depth notation (e.g. 2R, 3L)
  const distFromMax = maxIndex - layerIndex;
  const distFromMin = layerIndex;
  const key = distFromMax <= distFromMin ? `${axis}-max` : `${axis}-0`;
  const depth = distFromMax <= distFromMin ? distFromMax + 1 : distFromMin + 1;
  const face = OUTER_FACES[key];
  return formatNotation(`${depth}${face.label}`, face.cwDir, direction);
}
