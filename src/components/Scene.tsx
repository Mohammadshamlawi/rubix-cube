import { Canvas } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { RubiksCube } from './RubiksCube';
import { Controls } from './Controls';
import { CubeRotator } from './CubeRotator';

export function Scene() {
  return (
    <Canvas camera={{ position: [4, 3.5, 4], fov: 45 }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 8, 5]} intensity={1.0} />
      <directionalLight position={[-3, 4, -2]} intensity={0.3} />
      <Environment preset="studio" environmentIntensity={0.3} />
      <CubeRotator>
        <RubiksCube />
      </CubeRotator>
      <Controls />
    </Canvas>
  );
}
