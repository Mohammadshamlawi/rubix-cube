export interface GridPosition {
  x: number;
  y: number;
  z: number;
}

export interface CubieFaceColors {
  px?: string; // +X right
  nx?: string; // -X left
  py?: string; // +Y top
  ny?: string; // -Y bottom
  pz?: string; // +Z front
  nz?: string; // -Z back
}

export interface CubieData {
  id: string;
  gridPosition: GridPosition;
  faceColors: CubieFaceColors;
}
