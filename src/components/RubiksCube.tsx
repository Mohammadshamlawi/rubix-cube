import { useRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three-stdlib';
import JEASINGS from 'jeasings';
import { useCubeStore } from '../store/cubeStore';
import type { Axis } from '../models/Moves';
import type { CubieFaceColors } from '../models/CubeState';

// --- constants -----------------------------------------------------------

const BODY_COLOR = '#1a1a1a';
const STICKER_OFFSET = 0.001;
const STICKER_INSET = 0.15;
const STICKER_RADIUS = 0.08;

// Max instances (supports up to 6×6×6)
const MAX_BODIES = 216;
const MAX_STICKERS = 216;

// --- pre-allocated temporaries (zero-alloc render loop) ------------------

const _mat4 = new THREE.Matrix4();
const _stickerMat = new THREE.Matrix4();
const _rotMat = new THREE.Matrix4();
const _euler = new THREE.Euler();

// --- geometry helpers ----------------------------------------------------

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

// --- face definitions (sticker offsets + rotations) -----------------------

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

// --- sticker instance data -----------------------------------------------

interface StickerInstance {
  cubieIndex: number;
  localMatrix: THREE.Matrix4;
  color: THREE.Color;
}

// --- animation state -----------------------------------------------------

interface AnimState {
  axis: Axis;
  affectedIndices: Set<number>;
  target: { angle: number };
}

// --- component -----------------------------------------------------------

export function RubiksCube() {
  const config = useCubeStore(s => s.config);
  const cubies = useCubeStore(s => s.cubies);
  const pendingMove = useCubeStore(s => s.pendingMove);
  const isAnimating = useCubeStore(s => s.isAnimating);
  const setAnimating = useCubeStore(s => s.setAnimating);
  const executeMove = useCubeStore(s => s.executeMove);
  const clearPending = useCubeStore(s => s.clearPending);

  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const stickerRef = useRef<THREE.InstancedMesh>(null);
  const animRef = useRef<AnimState | null>(null);

  const { cubieSize, gap, dimensions } = config;

  // Shared geometries (recreated only when cubieSize changes)
  const bodyGeo = useMemo(
    () => new RoundedBoxGeometry(cubieSize, cubieSize, cubieSize, 4, 0.06),
    [cubieSize],
  );
  const stickerGeo = useMemo(() => createStickerGeometry(cubieSize), [cubieSize]);

  // Shared materials (created once)
  const bodyMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: BODY_COLOR, roughness: 0.5, metalness: 0.1 }),
    [],
  );
  const stickerMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.0 }),
    [],
  );

  // Pre-compute sticker local matrices + colors from cubie state
  const stickerData = useMemo(() => {
    const half = cubieSize / 2;
    const result: StickerInstance[] = [];

    cubies.forEach((cubie, cubieIndex) => {
      for (const face of FACE_DEFS) {
        const colorStr = cubie.faceColors[face.key];
        if (!colorStr) continue;

        const offset = half + STICKER_OFFSET;
        const localMatrix = new THREE.Matrix4().compose(
          new THREE.Vector3(
            face.dir[0] * offset,
            face.dir[1] * offset,
            face.dir[2] * offset,
          ),
          new THREE.Quaternion().setFromEuler(face.euler),
          new THREE.Vector3(1, 1, 1),
        );

        result.push({ cubieIndex, localMatrix, color: new THREE.Color(colorStr) });
      }
    });

    return result;
  }, [cubies, cubieSize]);

  // Grid-to-world constants
  const step = cubieSize + gap;
  const offsetX = (dimensions.x - 1) / 2;
  const offsetY = (dimensions.y - 1) / 2;
  const offsetZ = (dimensions.z - 1) / 2;

  // Set sticker colors once when stickerData changes (not every frame)
  useEffect(() => {
    if (!stickerRef.current) return;
    stickerData.forEach((s, i) => stickerRef.current!.setColorAt(i, s.color));
    stickerRef.current.count = stickerData.length;
    if (stickerRef.current.instanceColor) {
      stickerRef.current.instanceColor.needsUpdate = true;
    }
  }, [stickerData]);

  // Set static instance matrices when cubies change (no animation)
  useEffect(() => {
    if (!bodyRef.current || !stickerRef.current) return;

    cubies.forEach((cubie, i) => {
      const wx = (cubie.gridPosition.x - offsetX) * step;
      const wy = (cubie.gridPosition.y - offsetY) * step;
      const wz = (cubie.gridPosition.z - offsetZ) * step;
      _mat4.makeTranslation(wx, wy, wz);
      bodyRef.current!.setMatrixAt(i, _mat4);
    });
    bodyRef.current.count = cubies.length;
    bodyRef.current.instanceMatrix.needsUpdate = true;

    stickerData.forEach((s, i) => {
      const cubie = cubies[s.cubieIndex];
      const wx = (cubie.gridPosition.x - offsetX) * step;
      const wy = (cubie.gridPosition.y - offsetY) * step;
      const wz = (cubie.gridPosition.z - offsetZ) * step;
      _mat4.makeTranslation(wx, wy, wz);
      _stickerMat.copy(_mat4).multiply(s.localMatrix);
      stickerRef.current!.setMatrixAt(i, _stickerMat);
    });
    stickerRef.current.instanceMatrix.needsUpdate = true;
  }, [cubies, stickerData, step, offsetX, offsetY, offsetZ]);

  // Start animation when a move is queued
  useEffect(() => {
    if (!pendingMove || isAnimating) return;

    const move = pendingMove;
    setAnimating(true);
    clearPending();

    const affected = new Set<number>();
    cubies.forEach((cubie, i) => {
      if (cubie.gridPosition[move.axis] === move.layerIndex) {
        affected.add(i);
      }
    });

    const target = { angle: 0 };
    animRef.current = { axis: move.axis, affectedIndices: affected, target };

    new JEASINGS.JEasing(target)
      .to({ angle: move.direction * (Math.PI / 2) }, config.animationSpeed)
      .easing(JEASINGS.Cubic.InOut)
      .start()
      .onComplete(() => {
        animRef.current = null;
        executeMove(move);
        setAnimating(false);
      });
  }, [pendingMove, isAnimating, cubies, config.animationSpeed, setAnimating, clearPending, executeMove]);

  // Render loop: tick easing + update matrices during animation
  useFrame(() => {
    JEASINGS.update();

    const anim = animRef.current;
    if (!anim || !bodyRef.current || !stickerRef.current) return;

    // Build rotation matrix for the animated slice
    _euler.set(0, 0, 0);
    _euler[anim.axis] = anim.target.angle;
    _rotMat.makeRotationFromEuler(_euler);

    // Update body instance matrices
    cubies.forEach((cubie, i) => {
      const wx = (cubie.gridPosition.x - offsetX) * step;
      const wy = (cubie.gridPosition.y - offsetY) * step;
      const wz = (cubie.gridPosition.z - offsetZ) * step;
      _mat4.makeTranslation(wx, wy, wz);

      if (anim.affectedIndices.has(i)) {
        _mat4.premultiply(_rotMat);
      }

      bodyRef.current!.setMatrixAt(i, _mat4);
    });
    bodyRef.current.instanceMatrix.needsUpdate = true;

    // Update sticker instance matrices
    stickerData.forEach((s, i) => {
      const cubie = cubies[s.cubieIndex];
      const wx = (cubie.gridPosition.x - offsetX) * step;
      const wy = (cubie.gridPosition.y - offsetY) * step;
      const wz = (cubie.gridPosition.z - offsetZ) * step;
      _mat4.makeTranslation(wx, wy, wz);

      if (anim.affectedIndices.has(s.cubieIndex)) {
        _mat4.premultiply(_rotMat);
      }

      _stickerMat.copy(_mat4).multiply(s.localMatrix);
      stickerRef.current!.setMatrixAt(i, _stickerMat);
    });
    stickerRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh
        key={`body-${cubieSize}`}
        ref={bodyRef}
        args={[bodyGeo, bodyMat, MAX_BODIES]}
        frustumCulled={false}
      />
      <instancedMesh
        key={`sticker-${cubieSize}`}
        ref={stickerRef}
        args={[stickerGeo, stickerMat, MAX_STICKERS]}
        frustumCulled={false}
      />
    </>
  );
}
