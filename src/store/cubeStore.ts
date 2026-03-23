import { create } from 'zustand';
import type { CubeConfig } from '../models/CubeConfig';
import { DEFAULT_CONFIG } from '../models/CubeConfig';
import type { CubieData } from '../models/CubeState';
import type { Move } from '../models/Moves';
import { invertMove, FACE_NAMES, faceToMove } from '../models/Moves';
import { buildCubies } from '../utils/cubeBuilder';
import { applyMoveToState } from '../utils/rotationEngine';

interface CubeStore {
  config: CubeConfig;
  cubies: CubieData[];
  moveHistory: Move[];
  isAnimating: boolean;
  pendingMove: Move | null;

  setConfig: (partial: Partial<CubeConfig>) => void;
  rebuildCube: () => void;
  queueMove: (move: Move) => void;
  executeMove: (move: Move) => void;
  clearPending: () => void;
  undo: () => void;
  scramble: () => void;
  reset: () => void;
  setAnimating: (val: boolean) => void;
}

export const useCubeStore = create<CubeStore>((set, get) => ({
  config: DEFAULT_CONFIG,
  cubies: buildCubies(DEFAULT_CONFIG),
  moveHistory: [],
  isAnimating: false,
  pendingMove: null,

  setConfig: (partial) => {
    const config = { ...get().config, ...partial };
    set({ config, cubies: buildCubies(config), moveHistory: [], pendingMove: null });
  },

  rebuildCube: () => {
    const { config } = get();
    set({ cubies: buildCubies(config), moveHistory: [], pendingMove: null, isAnimating: false });
  },

  queueMove: (move) => {
    if (get().isAnimating) return;
    set({ pendingMove: move });
  },

  executeMove: (move) => {
    const { cubies, config, moveHistory } = get();
    set({
      cubies: applyMoveToState(cubies, move, config.dimensions),
      moveHistory: [...moveHistory, move],
    });
  },

  clearPending: () => set({ pendingMove: null }),

  undo: () => {
    const { moveHistory, cubies, config, isAnimating } = get();
    if (isAnimating || moveHistory.length === 0) return;
    const lastMove = moveHistory[moveHistory.length - 1];
    const inverse = invertMove(lastMove);
    set({
      cubies: applyMoveToState(cubies, inverse, config.dimensions),
      moveHistory: moveHistory.slice(0, -1),
    });
  },

  scramble: () => {
    const { config } = get();
    let cubies = buildCubies(config);
    const moves: Move[] = [];
    const count = 20;
    for (let i = 0; i < count; i++) {
      const face = FACE_NAMES[Math.floor(Math.random() * FACE_NAMES.length)];
      const move = faceToMove(face, config.dimensions);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const m: Move = { ...move, direction: dir as 1 | -1 };
      cubies = applyMoveToState(cubies, m, config.dimensions);
      moves.push(m);
    }
    set({ cubies, moveHistory: moves, pendingMove: null, isAnimating: false });
  },

  reset: () => {
    get().rebuildCube();
  },

  setAnimating: (val) => set({ isAnimating: val }),
}));
