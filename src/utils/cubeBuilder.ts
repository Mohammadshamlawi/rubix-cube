import type { CubeConfig } from '../models/CubeConfig';
import type { CubieData, GridPosition } from '../models/CubeState';
import { resolveExposedFaces } from './colorResolver';

export function buildCubies(config: CubeConfig): CubieData[] {
  const { dimensions, faceColors } = config;
  const cubies: CubieData[] = [];

  for (let x = 0; x < dimensions.x; x++) {
    for (let y = 0; y < dimensions.y; y++) {
      for (let z = 0; z < dimensions.z; z++) {
        // Skip fully internal cubies
        const isInternal =
          x > 0 && x < dimensions.x - 1 &&
          y > 0 && y < dimensions.y - 1 &&
          z > 0 && z < dimensions.z - 1;

        if (isInternal) continue;

        const gridPosition: GridPosition = { x, y, z };
        cubies.push({
          id: `${x}-${y}-${z}`,
          gridPosition,
          faceColors: resolveExposedFaces(gridPosition, dimensions, faceColors),
        });
      }
    }
  }

  return cubies;
}

export function gridToWorld(
  gridPos: GridPosition,
  config: CubeConfig,
): [number, number, number] {
  const { dimensions, cubieSize, gap } = config;
  const step = cubieSize + gap;
  return [
    (gridPos.x - (dimensions.x - 1) / 2) * step,
    (gridPos.y - (dimensions.y - 1) / 2) * step,
    (gridPos.z - (dimensions.z - 1) / 2) * step,
  ];
}
