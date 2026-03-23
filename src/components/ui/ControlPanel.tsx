import { useCubeStore } from '../../store/cubeStore';
import { faceToMove, invertMove } from '../../models/Moves';
import type { FaceName } from '../../models/Moves';

const FACES: FaceName[] = ['R', 'L', 'U', 'D', 'F', 'B'];

export function ControlPanel() {
  const queueMove = useCubeStore(s => s.queueMove);
  const scramble = useCubeStore(s => s.scramble);
  const reset = useCubeStore(s => s.reset);
  const undo = useCubeStore(s => s.undo);
  const isAnimating = useCubeStore(s => s.isAnimating);
  const dimensions = useCubeStore(s => s.config.dimensions);

  const handleFaceMove = (face: FaceName, prime: boolean) => {
    const move = faceToMove(face, dimensions);
    queueMove(prime ? invertMove(move) : move);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Moves</h2>
      <div className="grid grid-cols-4 gap-2">
        {FACES.map(face => (
          <div key={face} className="flex gap-1">
            <button
              className="flex-1 rounded bg-gray-700 px-2 py-1.5 text-sm font-mono hover:bg-gray-600 disabled:opacity-40"
              disabled={isAnimating}
              onClick={() => handleFaceMove(face, false)}
            >
              {face}
            </button>
            <button
              className="flex-1 rounded bg-gray-700 px-2 py-1.5 text-sm font-mono hover:bg-gray-600 disabled:opacity-40"
              disabled={isAnimating}
              onClick={() => handleFaceMove(face, true)}
            >
              {face}'
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        <button
          className="flex-1 rounded bg-blue-600 px-3 py-2 text-sm font-semibold hover:bg-blue-500 disabled:opacity-40"
          disabled={isAnimating}
          onClick={scramble}
        >
          Scramble
        </button>
        <button
          className="flex-1 rounded bg-amber-600 px-3 py-2 text-sm font-semibold hover:bg-amber-500 disabled:opacity-40"
          disabled={isAnimating}
          onClick={undo}
        >
          Undo
        </button>
        <button
          className="flex-1 rounded bg-red-600 px-3 py-2 text-sm font-semibold hover:bg-red-500 disabled:opacity-40"
          disabled={isAnimating}
          onClick={reset}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
