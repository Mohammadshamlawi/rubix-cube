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
    right: '#B90000',   // red
    left: '#FF5900',    // orange
    top: '#FFFFFF',     // white
    bottom: '#FFD500',  // yellow
    front: '#009E60',   // green
    back: '#0051BA',    // blue
  },
  cubieSize: 0.95,
  gap: 0.05,
  animationSpeed: 400,
};
