import type { Move } from '../../models/Moves';
import type { Dimensions } from '../../models/CubeConfig';
import { faceToMove, invertMove } from '../../models/Moves';
import type { FaceName, Direction } from '../../models/Moves';

/**
 * Parse a space-separated notation string (e.g. "R U' F2 M2") into Move objects.
 *
 * Supports:
 * - Face moves: R, L, U, D, F, B (with ' and 2 modifiers)
 * - Slice moves: M, E, S (middle layers)
 * - Cube rotations: x, y, z (all layers)
 * - Wide moves: u, d, f, b, r, l (two layers)
 */
export function notationToMoves(notation: string, dims: Dimensions): Move[] {
  const tokens = notation.trim().split(/\s+/).filter(Boolean);
  const moves: Move[] = [];
  for (const token of tokens) {
    const parsed = parseToken(token, dims);
    if (parsed) moves.push(...parsed);
  }
  return moves;
}

const FACE_RE = /^([URFDLB])(['2]?)$/;
const SLICE_RE = /^([MES])(['2]?)$/;
const ROTATION_RE = /^([xyz])(['2]?)$/;
const WIDE_RE = /^([urfdlb])(['2]?)$/;

function parseToken(token: string, dims: Dimensions): Move[] | null {
  // Standard face moves
  let match = token.match(FACE_RE);
  if (match) {
    const face = match[1] as FaceName;
    const mod = match[2];
    const base = faceToMove(face, dims);
    return applyModifier(base, mod);
  }

  // Slice moves: M, E, S
  match = token.match(SLICE_RE);
  if (match) {
    const slice = match[1];
    const mod = match[2];
    const base = sliceToMove(slice, dims);
    if (!base) return null;
    return applyModifier(base, mod);
  }

  // Cube rotations: x, y, z
  match = token.match(ROTATION_RE);
  if (match) {
    const axis = match[1];
    const mod = match[2];
    const moves = rotationToMoves(axis, dims);
    if (!moves) return null;
    return applyModifierToGroup(moves, mod);
  }

  // Wide moves: u, d, f, b, r, l
  match = token.match(WIDE_RE);
  if (match) {
    const wide = match[1];
    const mod = match[2];
    const moves = wideToMoves(wide, dims);
    if (!moves) return null;
    return applyModifierToGroup(moves, mod);
  }

  return null;
}

function applyModifier(base: Move, mod: string): Move[] {
  if (mod === "'") return [invertMove(base)];
  if (mod === '2') return [base, base];
  return [base];
}

function applyModifierToGroup(moves: Move[], mod: string): Move[] {
  if (mod === "'") return moves.map(m => invertMove(m));
  if (mod === '2') return [...moves, ...moves];
  return moves;
}

/**
 * Slice moves (middle layers, 3x3 only):
 * - M: x-axis middle layer, follows L direction (direction: 1)
 * - E: y-axis middle layer, follows D direction (direction: 1)
 * - S: z-axis middle layer, follows F direction (direction: -1)
 */
function sliceToMove(slice: string, dims: Dimensions): Move | null {
  switch (slice) {
    case 'M': return { axis: 'x', layerIndex: Math.floor(dims.x / 2), direction: 1 as Direction };
    case 'E': return { axis: 'y', layerIndex: Math.floor(dims.y / 2), direction: 1 as Direction };
    case 'S': return { axis: 'z', layerIndex: Math.floor(dims.z / 2), direction: -1 as Direction };
    default: return null;
  }
}

/**
 * Cube rotations (all layers on an axis):
 * - x: all x-axis layers in R direction (direction: -1)
 * - y: all y-axis layers in U direction (direction: -1)
 * - z: all z-axis layers in F direction (direction: -1)
 */
function rotationToMoves(axis: string, dims: Dimensions): Move[] | null {
  switch (axis) {
    case 'x':
      return Array.from({ length: dims.x }, (_, i) => ({
        axis: 'x' as const, layerIndex: i, direction: -1 as Direction,
      }));
    case 'y':
      return Array.from({ length: dims.y }, (_, i) => ({
        axis: 'y' as const, layerIndex: i, direction: -1 as Direction,
      }));
    case 'z':
      return Array.from({ length: dims.z }, (_, i) => ({
        axis: 'z' as const, layerIndex: i, direction: -1 as Direction,
      }));
    default: return null;
  }
}

/**
 * Wide moves (face + adjacent middle layer):
 * - u: U + E' = top two layers in U direction
 * - d: D + E  = bottom two layers in D direction
 * - r: R + M' = right two layers in R direction
 * - l: L + M  = left two layers in L direction
 * - f: F + S  = front two layers in F direction
 * - b: B + S' = back two layers in B direction
 */
function wideToMoves(wide: string, dims: Dimensions): Move[] | null {
  switch (wide) {
    case 'r': return [
      { axis: 'x', layerIndex: dims.x - 1, direction: -1 as Direction },
      { axis: 'x', layerIndex: dims.x - 2, direction: -1 as Direction },
    ];
    case 'l': return [
      { axis: 'x', layerIndex: 0, direction: 1 as Direction },
      { axis: 'x', layerIndex: 1, direction: 1 as Direction },
    ];
    case 'u': return [
      { axis: 'y', layerIndex: dims.y - 1, direction: -1 as Direction },
      { axis: 'y', layerIndex: dims.y - 2, direction: -1 as Direction },
    ];
    case 'd': return [
      { axis: 'y', layerIndex: 0, direction: 1 as Direction },
      { axis: 'y', layerIndex: 1, direction: 1 as Direction },
    ];
    case 'f': return [
      { axis: 'z', layerIndex: dims.z - 1, direction: -1 as Direction },
      { axis: 'z', layerIndex: dims.z - 2, direction: -1 as Direction },
    ];
    case 'b': return [
      { axis: 'z', layerIndex: 0, direction: 1 as Direction },
      { axis: 'z', layerIndex: 1, direction: 1 as Direction },
    ];
    default: return null;
  }
}
