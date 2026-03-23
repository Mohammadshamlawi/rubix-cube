import type { Dimensions } from '../models/CubeConfig';
import type { CubieData, GridPosition, CubieFaceColors } from '../models/CubeState';
import type { Move } from '../models/Moves';

function rotateGridPosition(
  pos: GridPosition,
  move: Move,
  dimensions: Dimensions,
): GridPosition {
  const { axis, direction } = move;
  const maxX = dimensions.x - 1;
  const maxY = dimensions.y - 1;
  const maxZ = dimensions.z - 1;

  if (axis === 'x') {
    return direction === -1
      ? { x: pos.x, y: pos.z, z: maxY - pos.y }
      : { x: pos.x, y: maxZ - pos.z, z: pos.y };
  }
  if (axis === 'y') {
    return direction === -1
      ? { x: maxZ - pos.z, y: pos.y, z: pos.x }
      : { x: pos.z, y: pos.y, z: maxX - pos.x };
  }
  return direction === -1
    ? { x: pos.y, y: maxX - pos.x, z: pos.z }
    : { x: maxY - pos.y, y: pos.x, z: pos.z };
}

function rotateFaceColors(
  colors: CubieFaceColors,
  move: Move,
): CubieFaceColors {
  const { axis, direction } = move;

  if (axis === 'x') {
    // CW (-90°): +Y→-Z, +Z→+Y, -Y→+Z, -Z→-Y
    // CCW (+90°): +Y→+Z, +Z→-Y, -Y→-Z, -Z→+Y
    return direction === -1
      ? { ...colors, py: colors.pz, nz: colors.py, ny: colors.nz, pz: colors.ny }
      : { ...colors, py: colors.nz, pz: colors.py, ny: colors.pz, nz: colors.ny };
  }
  if (axis === 'y') {
    // CW (-90°): +X→-Z, +Z→+X, -X→+Z, -Z→-X
    // CCW (+90°): +X→+Z, +Z→-X, -X→-Z, -Z→+X
    return direction === -1
      ? { ...colors, px: colors.nz, pz: colors.px, nx: colors.pz, nz: colors.nx }
      : { ...colors, px: colors.pz, nz: colors.px, nx: colors.nz, pz: colors.nx };
  }
  // CW (-90°): +X→+Y, +Y→-X, -X→-Y, -Y→+X
  // CCW (+90°): +X→-Y, -Y→-X, -X→+Y, +Y→+X
  return direction === -1
    ? { ...colors, ny: colors.px, px: colors.py, py: colors.nx, nx: colors.ny }
    : { ...colors, py: colors.px, nx: colors.py, ny: colors.nx, px: colors.ny };
}

export function applyMoveToState(cubies: CubieData[], move: Move, dimensions: Dimensions): CubieData[] {
  return cubies.map(cubie => {
    if (cubie.gridPosition[move.axis] !== move.layerIndex) return cubie;
    return {
      ...cubie,
      gridPosition: rotateGridPosition(cubie.gridPosition, move, dimensions),
      faceColors: rotateFaceColors(cubie.faceColors, move),
    };
  });
}
