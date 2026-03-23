import { useRef, useEffect, useCallback, createRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import JEASINGS from 'jeasings';
import { useCubeStore } from '../store/cubeStore';
import { Cubie } from './Cubie';
import { gridToWorld } from '../utils/cubeBuilder';

export function RubiksCube() {
  const cubeGroupRef = useRef<THREE.Group>(null);
  const rotationGroupRef = useRef<THREE.Group>(null);
  const cubieRefsMap = useRef<Map<string, React.RefObject<THREE.Group | null>>>(new Map());

  const config = useCubeStore(s => s.config);
  const cubies = useCubeStore(s => s.cubies);
  const pendingMove = useCubeStore(s => s.pendingMove);
  const isAnimating = useCubeStore(s => s.isAnimating);

  const setAnimating = useCubeStore(s => s.setAnimating);
  const executeMove = useCubeStore(s => s.executeMove);
  const clearPending = useCubeStore(s => s.clearPending);

  // Ensure refs exist for all cubies
  for (const cubie of cubies) {
    if (!cubieRefsMap.current.has(cubie.id)) {
      cubieRefsMap.current.set(cubie.id, createRef<THREE.Group>());
    }
  }

  // Sync cubie mesh positions from store data (after state changes or rebuild)
  useEffect(() => {
    for (const cubie of cubies) {
      const ref = cubieRefsMap.current.get(cubie.id);
      if (ref?.current) {
        const [wx, wy, wz] = gridToWorld(cubie.gridPosition, config);
        ref.current.position.set(wx, wy, wz);
      }
    }
  }, [cubies, config]);

  const animateMove = useCallback(() => {
    if (!pendingMove || isAnimating) return;
    if (!cubeGroupRef.current || !rotationGroupRef.current) return;

    const move = pendingMove;
    setAnimating(true);
    clearPending();

    // Find affected cubie meshes
    const affectedIds: string[] = [];
    for (const cubie of useCubeStore.getState().cubies) {
      if (cubie.gridPosition[move.axis] === move.layerIndex) {
        affectedIds.push(cubie.id);
      }
    }

    // Reset rotation group
    rotationGroupRef.current.rotation.set(0, 0, 0);

    // Attach affected cubies to rotation group
    for (const id of affectedIds) {
      const ref = cubieRefsMap.current.get(id);
      if (ref?.current) {
        rotationGroupRef.current.attach(ref.current);
      }
    }

    // Target rotation
    const target = { x: 0, y: 0, z: 0 };
    target[move.axis] = move.direction * (Math.PI / 2);

    new JEASINGS.JEasing(rotationGroupRef.current.rotation)
      .to(target, config.animationSpeed)
      .easing(JEASINGS.Cubic.InOut)
      .start()
      .onComplete(() => {
        if (!cubeGroupRef.current || !rotationGroupRef.current) return;

        // Reattach cubies back to main group
        const children = [...rotationGroupRef.current.children];
        for (const child of children) {
          cubeGroupRef.current.attach(child);
        }
        rotationGroupRef.current.rotation.set(0, 0, 0);

        // Reset each cubie's rotation and snap positions.
        // attach() preserves world transform including rotation, but
        // executeMove() cycles face colors in the store to match, so
        // the mesh must be unrotated for materials to map correctly.
        cubeGroupRef.current.children.forEach(child => {
          child.rotation.set(0, 0, 0);
          child.position.x = Math.round(child.position.x * 100) / 100;
          child.position.y = Math.round(child.position.y * 100) / 100;
          child.position.z = Math.round(child.position.z * 100) / 100;
        });

        // Update data in store
        executeMove(move);
        setAnimating(false);
      });
  }, [pendingMove, isAnimating, config.animationSpeed, setAnimating, clearPending, executeMove]);

  // Trigger animation when pendingMove changes
  useEffect(() => {
    if (pendingMove && !isAnimating) {
      animateMove();
    }
  }, [pendingMove, isAnimating, animateMove]);

  // Tick JEasings every frame
  useFrame(() => {
    JEASINGS.update();
  });

  return (
    <>
      <group ref={cubeGroupRef}>
        {cubies.map(cubie => (
          <Cubie
            key={cubie.id}
            ref={cubieRefsMap.current.get(cubie.id)}
            cubieData={cubie}
            config={config}
          />
        ))}
      </group>
      <group ref={rotationGroupRef} />
    </>
  );
}
