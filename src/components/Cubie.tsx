import { forwardRef, useMemo } from 'react';
import * as THREE from 'three';
import type { CubieData } from '../models/CubeState';
import type { CubeConfig } from '../models/CubeConfig';
import { gridToWorld } from '../utils/cubeBuilder';

const INTERNAL_COLOR = '#111111';

interface CubieProps {
  cubieData: CubieData;
  config: CubeConfig;
}

export const Cubie = forwardRef<THREE.Mesh, CubieProps>(({ cubieData, config }, ref) => {
  const position = gridToWorld(cubieData.gridPosition, config);
  const size = config.cubieSize;

  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z
  const materials = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: cubieData.faceColors.px || INTERNAL_COLOR }),
    new THREE.MeshStandardMaterial({ color: cubieData.faceColors.nx || INTERNAL_COLOR }),
    new THREE.MeshStandardMaterial({ color: cubieData.faceColors.py || INTERNAL_COLOR }),
    new THREE.MeshStandardMaterial({ color: cubieData.faceColors.ny || INTERNAL_COLOR }),
    new THREE.MeshStandardMaterial({ color: cubieData.faceColors.pz || INTERNAL_COLOR }),
    new THREE.MeshStandardMaterial({ color: cubieData.faceColors.nz || INTERNAL_COLOR }),
  ], [
    cubieData.faceColors.px, cubieData.faceColors.nx,
    cubieData.faceColors.py, cubieData.faceColors.ny,
    cubieData.faceColors.pz, cubieData.faceColors.nz,
  ]);

  return (
    <mesh
      ref={ref}
      position={position}
      material={materials}
      userData={{ cubieId: cubieData.id }}
    >
      <boxGeometry args={[size, size, size]} />
    </mesh>
  );
});

Cubie.displayName = 'Cubie';
