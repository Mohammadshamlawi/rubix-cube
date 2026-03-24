import type { Dimensions } from './CubeConfig';

export type Axis = 'x' | 'y' | 'z';
export type Direction = 1 | -1;

export interface Move {
  axis: Axis;
  layerIndex: number;
  direction: Direction;
}

export function invertMove(move: Move): Move {
  return { ...move, direction: (move.direction * -1) as Direction };
}

export type FaceName = 'R' | 'L' | 'U' | 'D' | 'F' | 'B';

export function faceToMove(face: FaceName, dimensions: Dimensions): Move {
  switch (face) {
    case 'R': return { axis: 'x', layerIndex: dimensions.x - 1, direction: -1 };
    case 'L': return { axis: 'x', layerIndex: 0, direction: 1 };
    case 'U': return { axis: 'y', layerIndex: dimensions.y - 1, direction: -1 };
    case 'D': return { axis: 'y', layerIndex: 0, direction: 1 };
    case 'F': return { axis: 'z', layerIndex: dimensions.z - 1, direction: -1 };
    case 'B': return { axis: 'z', layerIndex: 0, direction: 1 };
  }
}

export const FACE_NAMES: FaceName[] = ['R', 'L', 'U', 'D', 'F', 'B'];

export type SolverState = 'idle' | 'solving' | 'paused';

export type SolverType = 'history' | 'algorithm';

export interface SolverMove {
  move: Move;
  notation: string;
  status: 'pending' | 'active' | 'done';
}
