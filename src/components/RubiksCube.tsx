import { useRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three-stdlib';
import JEASINGS from 'jeasings';
import { useCubeStore } from '../store/cubeStore';
import type { Axis } from '../models/Moves';
import type { CubieFaceColors } from '../models/CubeState';

const BODY_COLOR = '#1a1a1a';
const STICKER_OFFSET = 0.001;
const STICKER_INSET = 0.15;
const STICKER_RADIUS = 0.08;
const MAX_BODIES = 216;
const MAX_STICKERS = 216;

const _mat4 = new THREE.Matrix4();
const _stickerMat = new THREE.Matrix4();
const _rotMat = new THREE.Matrix4();
const _euler = new THREE.Euler();

function createStickerGeometry(size: number): THREE.ShapeGeometry {
  const w = size - STICKER_INSET;
  const r = STICKER_RADIUS;
  const x = -w / 2;
  const y = -w / 2;

  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + w - r);
  shape.quadraticCurveTo(x + w, y + w, x + w - r, y + w);
  shape.lineTo(x + r, y + w);
  shape.quadraticCurveTo(x, y + w, x, y + w - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  return new THREE.ShapeGeometry(shape);
}

interface FaceDef {
  key: keyof CubieFaceColors;
  dir: [number, number, number];
  euler: THREE.Euler;
}

const FACE_DEFS: FaceDef[] = [
  { key: 'px', dir: [1, 0, 0], euler: new THREE.Euler(0, Math.PI / 2, 0) },
  { key: 'nx', dir: [-1, 0, 0], euler: new THREE.Euler(0, -Math.PI / 2, 0) },
  { key: 'py', dir: [0, 1, 0], euler: new THREE.Euler(-Math.PI / 2, 0, 0) },
  { key: 'ny', dir: [0, -1, 0], euler: new THREE.Euler(Math.PI / 2, 0, 0) },
  { key: 'pz', dir: [0, 0, 1], euler: new THREE.Euler(0, 0, 0) },
  { key: 'nz', dir: [0, 0, -1], euler: new THREE.Euler(0, Math.PI, 0) },
];

// Pre-compute local matrices for each face direction (only depends on cubieSize)
function buildFaceLocalMatrices(cubieSize: number): Map<keyof CubieFaceColors, THREE.Matrix4> {
  const half = cubieSize / 2;
  const offset = half + STICKER_OFFSET;
  const map = new Map<keyof CubieFaceColors, THREE.Matrix4>();
  for (const face of FACE_DEFS) {
    const mat = new THREE.Matrix4().compose(
      new THREE.Vector3(face.dir[0] * offset, face.dir[1] * offset, face.dir[2] * offset),
      new THREE.Quaternion().setFromEuler(face.euler),
      new THREE.Vector3(1, 1, 1),
    );
    map.set(face.key, mat);
  }
  return map;
}

interface StickerInstance {
  cubieIndex: number;
  faceKey: keyof CubieFaceColors;
  color: THREE.Color;
}

interface AnimState {
  axis: Axis;
  affectedIndices: Set<number>;
  target: { angle: number };
}

function updateMatrices(
  cubies: ReturnType<typeof useCubeStore.getState>['cubies'],
  stickerInstances: StickerInstance[],
  faceLocalMatrices: Map<keyof CubieFaceColors, THREE.Matrix4>,
  bodyMesh: THREE.InstancedMesh,
  stickerMesh: THREE.InstancedMesh,
  step: number,
  offsetX: number,
  offsetY: number,
  offsetZ: number,
  rotMat?: THREE.Matrix4,
  affected?: Set<number>,
) {
  cubies.forEach((cubie, i) => {
    const wx = (cubie.gridPosition.x - offsetX) * step;
    const wy = (cubie.gridPosition.y - offsetY) * step;
    const wz = (cubie.gridPosition.z - offsetZ) * step;
    _mat4.makeTranslation(wx, wy, wz);
    if (rotMat && affected?.has(i)) _mat4.premultiply(rotMat);
    bodyMesh.setMatrixAt(i, _mat4);
  });
  bodyMesh.count = cubies.length;
  bodyMesh.instanceMatrix.needsUpdate = true;

  stickerInstances.forEach((s, i) => {
    const cubie = cubies[s.cubieIndex];
    const wx = (cubie.gridPosition.x - offsetX) * step;
    const wy = (cubie.gridPosition.y - offsetY) * step;
    const wz = (cubie.gridPosition.z - offsetZ) * step;
    _mat4.makeTranslation(wx, wy, wz);
    if (rotMat && affected?.has(s.cubieIndex)) _mat4.premultiply(rotMat);
    _stickerMat.copy(_mat4).multiply(faceLocalMatrices.get(s.faceKey)!);
    stickerMesh.setMatrixAt(i, _stickerMat);
  });
  stickerMesh.count = stickerInstances.length;
  stickerMesh.instanceMatrix.needsUpdate = true;
}

export function RubiksCube() {
  const config = useCubeStore(s => s.config);
  const cubies = useCubeStore(s => s.cubies);
  const pendingMove = useCubeStore(s => s.pendingMove);
  const isAnimating = useCubeStore(s => s.isAnimating);
  const setAnimating = useCubeStore(s => s.setAnimating);
  const clearPending = useCubeStore(s => s.clearPending);
  const completeMoveAnimation = useCubeStore(s => s.completeMoveAnimation);

  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const stickerRef = useRef<THREE.InstancedMesh>(null);
  const animRef = useRef<AnimState | null>(null);

  const { cubieSize, gap, dimensions } = config;

  const bodyGeo = useMemo(() => new RoundedBoxGeometry(cubieSize, cubieSize, cubieSize, 4, 0.06), [cubieSize]);
  const stickerGeo = useMemo(() => createStickerGeometry(cubieSize), [cubieSize]);

  useEffect(() => () => bodyGeo.dispose(), [bodyGeo]);
  useEffect(() => () => stickerGeo.dispose(), [stickerGeo]);

  const bodyMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: BODY_COLOR, roughness: 0.5, metalness: 0.1 }),
    [],
  );
  const stickerMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.0 }),
    [],
  );

  useEffect(() => () => { bodyMat.dispose(); stickerMat.dispose(); }, [bodyMat, stickerMat]);

  // Face local matrices only depend on cubieSize, not on cubie state
  const faceLocalMatrices = useMemo(() => buildFaceLocalMatrices(cubieSize), [cubieSize]);

  // Sticker instances: only store cubieIndex, faceKey, and color (no Matrix4 per sticker)
  const stickerInstances = useMemo(() => {
    const result: StickerInstance[] = [];
    cubies.forEach((cubie, cubieIndex) => {
      for (const face of FACE_DEFS) {
        const colorStr = cubie.faceColors[face.key];
        if (!colorStr) continue;
        result.push({ cubieIndex, faceKey: face.key, color: new THREE.Color(colorStr) });
      }
    });
    return result;
  }, [cubies]);

  const step = cubieSize + gap;
  const offsetX = (dimensions.x - 1) / 2;
  const offsetY = (dimensions.y - 1) / 2;
  const offsetZ = (dimensions.z - 1) / 2;

  // Set sticker colors when instances change
  useEffect(() => {
    if (!stickerRef.current) return;
    stickerInstances.forEach((s, i) => stickerRef.current!.setColorAt(i, s.color));
    stickerRef.current.count = stickerInstances.length;
    if (stickerRef.current.instanceColor) {
      stickerRef.current.instanceColor.needsUpdate = true;
    }
  }, [stickerInstances]);

  // Set static matrices when cubies change
  useEffect(() => {
    if (!bodyRef.current || !stickerRef.current) return;
    updateMatrices(cubies, stickerInstances, faceLocalMatrices, bodyRef.current, stickerRef.current, step, offsetX, offsetY, offsetZ);
  }, [cubies, stickerInstances, faceLocalMatrices, step, offsetX, offsetY, offsetZ]);

  useEffect(() => {
    if (!pendingMove || isAnimating) return;

    const move = pendingMove;
    setAnimating(true);
    clearPending();

    const affected = new Set<number>();
    cubies.forEach((cubie, i) => {
      if (cubie.gridPosition[move.axis] === move.layerIndex) affected.add(i);
    });

    const target = { angle: 0 };
    animRef.current = { axis: move.axis, affectedIndices: affected, target };

    new JEASINGS.JEasing(target)
      .to({ angle: move.direction * (Math.PI / 2) }, config.animationSpeed)
      .easing(JEASINGS.Cubic.InOut)
      .start()
      .onComplete(() => {
        animRef.current = null;
        completeMoveAnimation(move);
      });
  }, [pendingMove, isAnimating, cubies, config.animationSpeed, setAnimating, clearPending, completeMoveAnimation]);

  useFrame(() => {
    JEASINGS.update();

    const anim = animRef.current;
    if (!anim || !bodyRef.current || !stickerRef.current) return;

    _euler.set(0, 0, 0);
    _euler[anim.axis] = anim.target.angle;
    _rotMat.makeRotationFromEuler(_euler);

    updateMatrices(
      cubies, stickerInstances, faceLocalMatrices,
      bodyRef.current, stickerRef.current,
      step, offsetX, offsetY, offsetZ,
      _rotMat, anim.affectedIndices,
    );
  });

  return (
    <>
      <instancedMesh key={`body-${cubieSize}`} ref={bodyRef} args={[bodyGeo, bodyMat, MAX_BODIES]} frustumCulled={false} />
      <instancedMesh key={`sticker-${cubieSize}`} ref={stickerRef} args={[stickerGeo, stickerMat, MAX_STICKERS]} frustumCulled={false} />
    </>
  );
}
