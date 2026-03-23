import { forwardRef, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import type { CubieData, CubieFaceColors } from '../models/CubeState';
import type { CubeConfig } from '../models/CubeConfig';
import { gridToWorld } from '../utils/cubeBuilder';

const BODY_COLOR = '#1a1a1a';
const STICKER_OFFSET = 0.001;
const STICKER_INSET = 0.15; // how much smaller the sticker is than the face
const STICKER_RADIUS = 0.08; // corner radius of the sticker

function createStickerGeometry(size: number): THREE.ShapeGeometry {
  const w = size - STICKER_INSET;
  const h = w;
  const r = STICKER_RADIUS;
  const x = -w / 2;
  const y = -h / 2;

  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  return new THREE.ShapeGeometry(shape);
}

interface StickerProps {
  color: string;
  position: [number, number, number];
  rotation: [number, number, number];
  geometry: THREE.ShapeGeometry;
}

function Sticker({ color, position, rotation, geometry }: StickerProps) {
  return (
    <mesh position={position} rotation={rotation} geometry={geometry}>
      <meshStandardMaterial color={color} roughness={0.3} metalness={0.0} />
    </mesh>
  );
}

interface FaceDef {
  key: keyof CubieFaceColors;
  position: (half: number) => [number, number, number];
  rotation: [number, number, number];
}

const FACE_DEFS: FaceDef[] = [
  { key: 'px', position: h => [h + STICKER_OFFSET, 0, 0], rotation: [0, Math.PI / 2, 0] },
  { key: 'nx', position: h => [-h - STICKER_OFFSET, 0, 0], rotation: [0, -Math.PI / 2, 0] },
  { key: 'py', position: h => [0, h + STICKER_OFFSET, 0], rotation: [-Math.PI / 2, 0, 0] },
  { key: 'ny', position: h => [0, -h - STICKER_OFFSET, 0], rotation: [Math.PI / 2, 0, 0] },
  { key: 'pz', position: h => [0, 0, h + STICKER_OFFSET], rotation: [0, 0, 0] },
  { key: 'nz', position: h => [0, 0, -h - STICKER_OFFSET], rotation: [0, Math.PI, 0] },
];

interface CubieProps {
  cubieData: CubieData;
  config: CubeConfig;
}

export const Cubie = forwardRef<THREE.Group, CubieProps>(({ cubieData, config }, ref) => {
  const position = gridToWorld(cubieData.gridPosition, config);
  const size = config.cubieSize;
  const half = size / 2;

  const stickerGeometry = useMemo(() => createStickerGeometry(size), [size]);

  const stickers = useMemo(() => {
    const result: { color: string; position: [number, number, number]; rotation: [number, number, number] }[] = [];
    for (const face of FACE_DEFS) {
      const color = cubieData.faceColors[face.key];
      if (color) {
        result.push({ color, position: face.position(half), rotation: face.rotation });
      }
    }
    return result;
  }, [
    cubieData.faceColors.px, cubieData.faceColors.nx,
    cubieData.faceColors.py, cubieData.faceColors.ny,
    cubieData.faceColors.pz, cubieData.faceColors.nz,
    half,
  ]);

  return (
    <group ref={ref} position={position} userData={{ cubieId: cubieData.id }}>
      <RoundedBox args={[size, size, size]} radius={0.06} smoothness={4}>
        <meshStandardMaterial color={BODY_COLOR} roughness={0.5} metalness={0.1} />
      </RoundedBox>
      {stickers.map((s, i) => (
        <Sticker key={i} color={s.color} position={s.position} rotation={s.rotation} geometry={stickerGeometry} />
      ))}
    </group>
  );
});

Cubie.displayName = 'Cubie';
