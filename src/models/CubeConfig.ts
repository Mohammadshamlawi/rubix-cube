export interface Dimensions {
  x: number;
  y: number;
  z: number;
}

export interface FaceColors {
  right: string;   // +X
  left: string;    // -X
  top: string;     // +Y
  bottom: string;  // -Y
  front: string;   // +Z
  back: string;    // -Z
}

export interface CubeConfig {
  dimensions: Dimensions;
  faceColors: FaceColors;
  cubieSize: number;
  gap: number;
  animationSpeed: number;
}

export const DEFAULT_CONFIG: CubeConfig = {
  dimensions: { x: 3, y: 3, z: 3 },
  faceColors: {
    right: '#DC422F',   // red
    left: '#FF6C22',    // orange
    top: '#FFFFFF',     // white
    bottom: '#FDDC3F',  // yellow
    front: '#00A850',   // green
    back: '#2D5DA1',    // blue
  },
  cubieSize: 0.95,
  gap: 0.05,
  animationSpeed: 400,
};
