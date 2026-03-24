import type { CubieData, CubieFaceColors } from '../../models/CubeState';

export type FaceId = 'U' | 'D' | 'F' | 'B' | 'L' | 'R';
export type StickerDir = keyof CubieFaceColors; // 'px'|'nx'|'py'|'ny'|'pz'|'nz'

/** Maps each face to its sticker direction on a cubie */
export const FACE_TO_DIR: Record<FaceId, StickerDir> = {
  U: 'py', D: 'ny', R: 'px', L: 'nx', F: 'pz', B: 'nz',
};

/** Center cubie positions for a 3x3x3 */
export const CENTERS: Record<FaceId, [number, number, number]> = {
  U: [1, 2, 1], D: [1, 0, 1],
  R: [2, 1, 1], L: [0, 1, 1],
  F: [1, 1, 2], B: [1, 1, 0],
};

export interface EdgeSlot {
  pos: [number, number, number];
  dirs: [StickerDir, StickerDir];
  faces: [FaceId, FaceId];
}

/** All 12 edge positions: [firstDir sticker, secondDir sticker] */
export const EDGES: Record<string, EdgeSlot> = {
  UF: { pos: [1, 2, 2], dirs: ['py', 'pz'], faces: ['U', 'F'] },
  UR: { pos: [2, 2, 1], dirs: ['py', 'px'], faces: ['U', 'R'] },
  UB: { pos: [1, 2, 0], dirs: ['py', 'nz'], faces: ['U', 'B'] },
  UL: { pos: [0, 2, 1], dirs: ['py', 'nx'], faces: ['U', 'L'] },

  DF: { pos: [1, 0, 2], dirs: ['ny', 'pz'], faces: ['D', 'F'] },
  DR: { pos: [2, 0, 1], dirs: ['ny', 'px'], faces: ['D', 'R'] },
  DB: { pos: [1, 0, 0], dirs: ['ny', 'nz'], faces: ['D', 'B'] },
  DL: { pos: [0, 0, 1], dirs: ['ny', 'nx'], faces: ['D', 'L'] },

  FR: { pos: [2, 1, 2], dirs: ['pz', 'px'], faces: ['F', 'R'] },
  FL: { pos: [0, 1, 2], dirs: ['pz', 'nx'], faces: ['F', 'L'] },
  BR: { pos: [2, 1, 0], dirs: ['nz', 'px'], faces: ['B', 'R'] },
  BL: { pos: [0, 1, 0], dirs: ['nz', 'nx'], faces: ['B', 'L'] },
};

export interface CornerSlot {
  pos: [number, number, number];
  dirs: [StickerDir, StickerDir, StickerDir];
  faces: [FaceId, FaceId, FaceId];
}

/** All 8 corner positions */
export const CORNERS: Record<string, CornerSlot> = {
  UFR: { pos: [2, 2, 2], dirs: ['py', 'pz', 'px'], faces: ['U', 'F', 'R'] },
  UFL: { pos: [0, 2, 2], dirs: ['py', 'pz', 'nx'], faces: ['U', 'F', 'L'] },
  UBR: { pos: [2, 2, 0], dirs: ['py', 'nz', 'px'], faces: ['U', 'B', 'R'] },
  UBL: { pos: [0, 2, 0], dirs: ['py', 'nz', 'nx'], faces: ['U', 'B', 'L'] },

  DFR: { pos: [2, 0, 2], dirs: ['ny', 'pz', 'px'], faces: ['D', 'F', 'R'] },
  DFL: { pos: [0, 0, 2], dirs: ['ny', 'pz', 'nx'], faces: ['D', 'F', 'L'] },
  DBR: { pos: [2, 0, 0], dirs: ['ny', 'nz', 'px'], faces: ['D', 'B', 'R'] },
  DBL: { pos: [0, 0, 0], dirs: ['ny', 'nz', 'nx'], faces: ['D', 'B', 'L'] },
};

/** Side faces in CW order when viewed from above */
export const SIDE_CW: FaceId[] = ['F', 'R', 'B', 'L'];

/** Right neighbor of each side face (CW from above) */
export const RIGHT_OF: Record<string, FaceId> = { F: 'R', R: 'B', B: 'L', L: 'F' };
/** Left neighbor of each side face (CCW from above) */
export const LEFT_OF: Record<string, FaceId> = { F: 'L', L: 'B', B: 'R', R: 'F' };

/** U-edge slots in CW order: U moves UF→UL→UB→UR→UF */
export const U_EDGE_CW: string[] = ['UF', 'UL', 'UB', 'UR'];

/** Target D-edge name for each side face */
export const D_EDGE_FOR: Record<string, string> = { F: 'DF', R: 'DR', B: 'DB', L: 'DL' };
/** Target U-edge name above each side face */
export const U_EDGE_FOR: Record<string, string> = { F: 'UF', R: 'UR', B: 'UB', L: 'UL' };

/** D-corner name for each pair of side faces (CW pair) */
export const D_CORNER_FOR: Record<string, string> = {
  FR: 'DFR', RB: 'DBR', BL: 'DBL', LF: 'DFL',
};
/** U-corner name above each D-corner */
export const U_CORNER_ABOVE: Record<string, string> = {
  DFR: 'UFR', DFL: 'UFL', DBR: 'UBR', DBL: 'UBL',
};

/** U-corner slots in CW order: U moves UFR→UFL→UBL→UBR→UFR */
export const U_CORNER_CW: string[] = ['UFR', 'UFL', 'UBL', 'UBR'];

/** Build a key for grid-position-based lookup */
export function gridKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

/** Build an index for O(1) cubie lookup by grid position */
export function buildCubieIndex(cubies: CubieData[]): Map<string, CubieData> {
  const map = new Map<string, CubieData>();
  for (const c of cubies) {
    map.set(gridKey(c.gridPosition.x, c.gridPosition.y, c.gridPosition.z), c);
  }
  return map;
}

export function getCubie(cubies: CubieData[], x: number, y: number, z: number): CubieData | undefined {
  return cubies.find(c =>
    c.gridPosition.x === x && c.gridPosition.y === y && c.gridPosition.z === z
  );
}
