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
      // Ignore when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();

      if (key === 's') {
        useCubeStore.getState().scramble();
        return;
      }
      if (key === 'z') {
        useCubeStore.getState().undo();
        return;
      }

      const face = KEY_TO_FACE[key];
      if (!face) return;

      const dimensions = useCubeStore.getState().config.dimensions;
      const move = faceToMove(face, dimensions);
      const finalMove = e.shiftKey ? invertMove(move) : move;
      useCubeStore.getState().queueMove(finalMove);
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return null;
}
