import { create } from 'zustand';
import type { CubeConfig } from '../models/CubeConfig';
import { DEFAULT_CONFIG } from '../models/CubeConfig';
import type { CubieData } from '../models/CubeState';
import type { Move, SolverMove, SolverState, SolverType } from '../models/Moves';
import { invertMove, FACE_NAMES, faceToMove } from '../models/Moves';
import { buildCubies } from '../utils/cubeBuilder';
import { applyMoveToState } from '../utils/rotationEngine';
import { generateHistorySolution, generateAlgorithmSolution, moveToNotation } from '../utils/solverEngine';
const SOLVER_RESET = { solverMoves: [] as SolverMove[], solverProgress: 0, moveQueue: [] as Move[] };

interface CubeStore {
  config: CubeConfig;
  cubies: CubieData[];
  moveHistory: Move[];
  isAnimating: boolean;
  pendingMove: Move | null;

  // Solver
  solverState: SolverState;
  solverType: SolverType;
  moveQueue: Move[];
  solverMoves: SolverMove[];
  solverProgress: number;
  _steppingBack: boolean;

  // Scramble
  scrambleMoveCount: number;

  setConfig: (partial: Partial<CubeConfig>) => void;
  queueMove: (move: Move) => void;
  clearPending: () => void;
  undo: () => void;
  scramble: () => void;
  reset: () => void;
  setAnimating: (val: boolean) => void;
  completeMoveAnimation: (move: Move) => void;

  // Solver actions
  setSolverType: (type: SolverType) => void;
  setScrambleMoveCount: (count: number) => void;
  startSolve: () => void;
  stopSolve: () => void;
  pauseSolve: () => void;
  resumeSolve: () => void;
  stepForward: () => void;
  stepBack: () => void;
}

function resetState(config: CubeConfig) {
  return {
    cubies: buildCubies(config),
    moveHistory: [] as Move[],
    pendingMove: null as Move | null,
    isAnimating: false,
    solverState: 'idle' as SolverState,
    moveQueue: [] as Move[],
    solverMoves: [] as SolverMove[],
    solverProgress: 0,
    _steppingBack: false,
  };
}

export const useCubeStore = create<CubeStore>((set, get) => ({
  config: DEFAULT_CONFIG,
  ...resetState(DEFAULT_CONFIG),
  solverType: 'algorithm' as SolverType,
  scrambleMoveCount: 20,

  setConfig: (partial) => {
    get().stopSolve();
    const config = { ...get().config, ...partial };
    set({ config, ...resetState(config) });
  },

  queueMove: (move) => {
    const { isAnimating, solverState } = get();
    if (isAnimating || solverState !== 'idle') return;
    set({ pendingMove: move, ...SOLVER_RESET });
  },

  clearPending: () => set({ pendingMove: null }),

  undo: () => {
    const { moveHistory, cubies, config, isAnimating, solverState } = get();
    if (isAnimating || solverState !== 'idle' || moveHistory.length === 0) return;
    const lastMove = moveHistory[moveHistory.length - 1];
    set({
      cubies: applyMoveToState(cubies, invertMove(lastMove), config.dimensions),
      moveHistory: moveHistory.slice(0, -1),
      ...SOLVER_RESET,
    });
  },

  scramble: () => {
    get().stopSolve();
    const { config, scrambleMoveCount, cubies: currentCubies, moveHistory: currentHistory } = get();
    let cubies = currentCubies;
    const newMoves: Move[] = [];
    for (let i = 0; i < scrambleMoveCount; i++) {
      const face = FACE_NAMES[Math.floor(Math.random() * FACE_NAMES.length)];
      const move = faceToMove(face, config.dimensions);
      const m: Move = { ...move, direction: (Math.random() < 0.5 ? 1 : -1) as 1 | -1 };
      cubies = applyMoveToState(cubies, m, config.dimensions);
      newMoves.push(m);
    }
    set({ cubies, moveHistory: [...currentHistory, ...newMoves], pendingMove: null, isAnimating: false, ...SOLVER_RESET });
  },

  reset: () => {
    get().stopSolve();
    set(resetState(get().config));
  },

  setAnimating: (val) => set({ isAnimating: val }),

  completeMoveAnimation: (move) => {
    const { cubies, config, moveHistory, moveQueue, solverState, solverMoves, solverProgress, _steppingBack } = get();

    const newCubies = applyMoveToState(cubies, move, config.dimensions);

    // Step-back: the animated move was an inverse — undo history & solver progress
    if (_steppingBack) {
      const rewindIdx = solverProgress + 1; // the move we're rewinding
      set({
        cubies: newCubies,
        moveHistory: moveHistory.slice(0, -1),
        isAnimating: false,
        pendingMove: null,
        _steppingBack: false,
        solverMoves: solverMoves.map((sm, i) =>
          i === rewindIdx ? { ...sm, status: 'pending' as const } : sm
        ),
        solverProgress: solverProgress,
        moveQueue: [solverMoves[rewindIdx].move, ...moveQueue],
      });
      return;
    }

    const newHistory = [...moveHistory, move];

    const isSolving = solverState === 'solving' || solverState === 'paused';
    const feedNext = solverState === 'solving' && moveQueue.length > 0;
    const nextProgress = feedNext ? solverProgress + 1 : solverProgress;

    const updatedSolverMoves = isSolving
      ? solverMoves.map((sm, i) =>
          i === solverProgress ? { ...sm, status: 'done' as const }
          : i === nextProgress && feedNext ? { ...sm, status: 'active' as const }
          : sm
        )
      : solverMoves;

    if (feedNext) {
      set({
        cubies: newCubies,
        moveHistory: newHistory,
        isAnimating: false,
        pendingMove: moveQueue[0],
        moveQueue: moveQueue.slice(1),
        solverMoves: updatedSolverMoves,
        solverProgress: nextProgress,
      });
    } else {
      const done = solverState === 'solving' && moveQueue.length === 0;
      set({
        cubies: newCubies,
        moveHistory: newHistory,
        isAnimating: false,
        pendingMove: null,
        solverState: done ? 'idle' : solverState,
        solverMoves: updatedSolverMoves,
      });
    }
  },

  setSolverType: (type) => set({ solverType: type }),
  setScrambleMoveCount: (count) => set({ scrambleMoveCount: Math.max(1, Math.min(100, count)) }),

  startSolve: () => {
    const { moveHistory, solverState, config, solverType, cubies } = get();
    if (solverState !== 'idle') return;

    let solution: Move[];
    const is3x3 = config.dimensions.x === 3 && config.dimensions.y === 3 && config.dimensions.z === 3;

    if (solverType === 'algorithm' && is3x3) {
      solution = generateAlgorithmSolution(cubies, config);
    } else {
      if (moveHistory.length === 0) return;
      solution = generateHistorySolution(moveHistory);
    }

    if (solution.length === 0) return;

    const solverMoves: SolverMove[] = solution.map((m, i) => ({
      move: m,
      notation: moveToNotation(m, config.dimensions),
      status: i === 0 ? 'active' as const : 'pending' as const,
    }));

    set({
      solverState: 'solving',
      moveQueue: solution.slice(1),
      solverMoves,
      solverProgress: 0,
      pendingMove: solution[0],
    });
  },

  stopSolve: () => {
    const { solverState, solverMoves } = get();
    if (solverState === 'idle') return;
    set({
      solverState: 'idle',
      moveQueue: [],
      solverMoves: solverMoves.map(sm =>
        sm.status === 'active' ? { ...sm, status: 'done' as const } : sm
      ),
    });
  },

  pauseSolve: () => {
    if (get().solverState !== 'solving') return;
    set({ solverState: 'paused' });
  },

  resumeSolve: () => {
    const { solverState, moveQueue, isAnimating, solverMoves, solverProgress } = get();
    if (solverState !== 'paused' || moveQueue.length === 0) return;

    if (!isAnimating) {
      // Feed next move immediately
      const nextProgress = solverProgress + 1;
      const nextSolverMoves = solverMoves.map((sm, i) =>
        i === nextProgress ? { ...sm, status: 'active' as const } : sm
      );
      set({
        solverState: 'solving',
        pendingMove: moveQueue[0],
        moveQueue: moveQueue.slice(1),
        solverMoves: nextSolverMoves,
        solverProgress: nextProgress,
      });
    } else {
      // Animation still running — just switch state, completeMoveAnimation will feed next
      set({ solverState: 'solving' });
    }
  },

  stepForward: () => {
    const { solverState, moveQueue, isAnimating, solverMoves, solverProgress } = get();
    if (solverState !== 'paused' || isAnimating || moveQueue.length === 0) return;

    const nextProgress = solverProgress + 1;
    set({
      pendingMove: moveQueue[0],
      moveQueue: moveQueue.slice(1),
      solverMoves: solverMoves.map((sm, i) =>
        i === nextProgress ? { ...sm, status: 'active' as const } : sm
      ),
      solverProgress: nextProgress,
    });
  },

  stepBack: () => {
    const { solverState, isAnimating, solverMoves, solverProgress } = get();
    if (solverState !== 'paused' || isAnimating) return;

    const lastDone = solverMoves[solverProgress];
    if (!lastDone || lastDone.status !== 'done') return;

    // Set inverse as pending move; completeMoveAnimation handles the rest via _steppingBack
    set({
      pendingMove: invertMove(lastDone.move),
      solverProgress: solverProgress - 1,
      _steppingBack: true,
    });
  },
}));
