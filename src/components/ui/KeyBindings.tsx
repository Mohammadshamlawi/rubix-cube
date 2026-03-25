import { useEffect } from 'react';
import { useCubeStore } from '../../store/cubeStore';
import { faceToMove, invertMove } from '../../models/Moves';
import type { FaceName } from '../../models/Moves';

const KEY_TO_FACE: Record<string, FaceName> = {
  r: 'R',
  l: 'L',
  u: 'U',
  d: 'D',
  f: 'F',
  b: 'B',
};

export function KeyBindings() {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();
      const state = useCubeStore.getState();

      // Space toggles solve/stop
      if (key === ' ') {
        e.preventDefault();
        if (state.solverState === 'idle') {
          state.startSolve();
        } else {
          state.stopSolve();
        }
        return;
      }

      // Arrow keys step through solution when paused
      if (state.solverState === 'paused') {
        if (key === 'arrowleft') { e.preventDefault(); state.stepBack(); return; }
        if (key === 'arrowright') { e.preventDefault(); state.stepForward(); return; }
      }

      // Block manual moves during solve
      if (state.solverState !== 'idle') return;

      if (key === 's') {
        state.scramble();
        return;
      }
      if (key === 'z') {
        state.undo();
        return;
      }

      const face = KEY_TO_FACE[key];
      if (!face) return;

      const dimensions = state.config.dimensions;
      const move = faceToMove(face, dimensions);
      const finalMove = e.shiftKey ? invertMove(move) : move;
      state.queueMove(finalMove);
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return null;
}
