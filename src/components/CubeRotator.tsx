import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { joystickState } from './joystickState';

const SPEED = 2.5; // radians per second at full displacement

export function CubeRotator({ children }: { children: React.ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);
  const _q = useRef(new THREE.Quaternion());
  const _axis = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const { x, y } = joystickState;
    if ((x === 0 && y === 0) || !groupRef.current) return;

    const mag = Math.sqrt(x * x + y * y);
    // Joystick X → rotate around world Y axis, Joystick Y → rotate around world X axis
    _axis.current.set(y, x, 0).normalize();
    _q.current.setFromAxisAngle(_axis.current, mag * SPEED * delta);
    groupRef.current.quaternion.premultiply(_q.current);
  });

  return <group ref={groupRef}>{children}</group>;
}
