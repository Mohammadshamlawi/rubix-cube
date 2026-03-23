import { Canvas } from '@react-three/fiber';
import { RubiksCube } from './RubiksCube';
import { Controls } from './Controls';

export function Scene() {
  return (
    <Canvas camera={{ position: [4, 4, 4], fov: 50 }}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 10, 5]} intensity={0.8} />
      <RubiksCube />
      <Controls />
    </Canvas>
  );
}
