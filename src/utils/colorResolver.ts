import type { Dimensions, FaceColors } from '../models/CubeConfig';
import type { GridPosition, CubieFaceColors } from '../models/CubeState';

export function resolveExposedFaces(
  gridPos: GridPosition,
  dimensions: Dimensions,
  faceColors: FaceColors,
): CubieFaceColors {
  const colors: CubieFaceColors = {};

  if (gridPos.x === dimensions.x - 1) colors.px = faceColors.right;
  if (gridPos.x === 0) colors.nx = faceColors.left;
  if (gridPos.y === dimensions.y - 1) colors.py = faceColors.top;
  if (gridPos.y === 0) colors.ny = faceColors.bottom;
  if (gridPos.z === dimensions.z - 1) colors.pz = faceColors.front;
  if (gridPos.z === 0) colors.nz = faceColors.back;

  return colors;
}
