import type { Dimensions } from '../models/CubeConfig';
import type { CubieData, GridPosition, CubieFaceColors } from '../models/CubeState';
import type { Move } from '../models/Moves';

export function selectCubiesForMove(cubies: CubieData[], move: Move): CubieData[] {
  return cubies.filter(c => c.gridPosition[move.axis] === move.layerIndex);
}

export function rotateGridPosition(
  pos: GridPosition,
  move: Move,
  dimensions: Dimensions,
): GridPosition {
  const { axis, direction } = move;
  const maxX = dimensions.x - 1;
  const maxY = dimensions.y - 1;
  const maxZ = dimensions.z - 1;

  if (axis === 'x') {
    // CW (dir=-1): (x, y, z) -> (x, z, maxY - y)
    // CCW (dir=1): (x, y, z) -> (x, maxZ - z, y)
    return direction === -1
      ? { x: pos.x, y: pos.z, z: maxY - pos.y }
      : { x: pos.x, y: maxZ - pos.z, z: pos.y };
  }
  if (axis === 'y') {
    // CW (dir=-1): (x, y, z) -> (maxZ - z, y, x)
    // CCW (dir=1): (x, y, z) -> (z, y, maxX - x)
    return direction === -1
      ? { x: maxZ - pos.z, y: pos.y, z: pos.x }
      : { x: pos.z, y: pos.y, z: maxX - pos.x };
  }
  // axis === 'z'
  // CW (dir=-1): (x, y, z) -> (y, maxX - x, z)
  // CCW (dir=1): (x, y, z) -> (maxY - y, x, z)
  return direction === -1
    ? { x: pos.y, y: maxX - pos.x, z: pos.z }
    : { x: maxY - pos.y, y: pos.x, z: pos.z };
}

export function rotateFaceColors(
  colors: CubieFaceColors,
  move: Move,
): CubieFaceColors {
  const { axis, direction } = move;
  const c = { ...colors };

  if (axis === 'x') {
    // Rotate around X: cycle py, pz, ny, nz
    if (direction === -1) {
      // CW (-90°): +Y→-Z, +Z→+Y, -Y→+Z, -Z→-Y
      return { ...c, py: c.pz, nz: c.py, ny: c.nz, pz: c.ny };
    }
    // CCW (+90°): +Y→+Z, +Z→-Y, -Y→-Z, -Z→+Y
    return { ...c, py: c.nz, pz: c.py, ny: c.pz, nz: c.ny };
  }
  if (axis === 'y') {
    // Rotate around Y: cycle px, pz, nx, nz
    if (direction === -1) {
      // CW (-90°): +X→-Z, +Z→+X, -X→+Z, -Z→-X
      return { ...c, px: c.nz, pz: c.px, nx: c.pz, nz: c.nx };
    }
    // CCW (+90°): +X→+Z, +Z→-X, -X→-Z, -Z→+X
    return { ...c, px: c.pz, nz: c.px, nx: c.nz, pz: c.nx };
  }
  // axis === 'z': cycle px, py, nx, ny
  if (direction === -1) {
    // CW (-90°): +X→+Y, +Y→-X, -X→-Y, -Y→+X
    return { ...c, ny: c.px, px: c.py, py: c.nx, nx: c.ny };
  }
  // CCW (+90°): +X→-Y, -Y→-X, -X→+Y, +Y→+X
  return { ...c, py: c.px, nx: c.py, ny: c.nx, px: c.ny };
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
