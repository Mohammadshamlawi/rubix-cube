import type { Move } from '../../models/Moves';
import type { Dimensions } from '../../models/CubeConfig';
import { faceToMove, invertMove } from '../../models/Moves';
import type { FaceName } from '../../models/Moves';

/**
 * Parse a space-separated notation string (e.g. "R U' F2") into Move objects.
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

const TOKEN_RE = /^([URFDLB])(['2]?)$/;

function parseToken(token: string, dims: Dimensions): Move[] | null {
  const match = token.match(TOKEN_RE);
  if (!match) return null;

  const face = match[1] as FaceName;
  const mod = match[2];
  const base = faceToMove(face, dims);

  if (mod === "'") return [invertMove(base)];
  if (mod === '2') return [base, base];
  return [base];
}
