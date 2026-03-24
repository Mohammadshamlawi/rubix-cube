import { useCubeStore } from '../../store/cubeStore';
import { faceToMove, invertMove, FACE_NAMES } from '../../models/Moves';
import type { FaceName } from '../../models/Moves';

export function ControlPanel() {
  const queueMove = useCubeStore(s => s.queueMove);
  const scramble = useCubeStore(s => s.scramble);
  const reset = useCubeStore(s => s.reset);
  const undo = useCubeStore(s => s.undo);
  const isAnimating = useCubeStore(s => s.isAnimating);
  const solverState = useCubeStore(s => s.solverState);
  const dimensions = useCubeStore(s => s.config.dimensions);
  const scrambleMoveCount = useCubeStore(s => s.scrambleMoveCount);
  const setScrambleMoveCount = useCubeStore(s => s.setScrambleMoveCount);

  const disabled = isAnimating || solverState !== 'idle';

  const handleFaceMove = (face: FaceName, prime: boolean) => {
    const move = faceToMove(face, dimensions);
    queueMove(prime ? invertMove(move) : move);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Moves</h2>
      <div className="grid grid-cols-4 gap-2">
        {FACE_NAMES.map(face => (
          <div key={face} className="flex gap-1">
            <button
              className="flex-1 rounded bg-gray-700 px-2 py-1.5 text-sm font-mono hover:bg-gray-600 disabled:opacity-40"
              disabled={disabled}
              onClick={() => handleFaceMove(face, false)}
            >
              {face}
            </button>
            <button
              className="flex-1 rounded bg-gray-700 px-2 py-1.5 text-sm font-mono hover:bg-gray-600 disabled:opacity-40"
              disabled={disabled}
              onClick={() => handleFaceMove(face, true)}
            >
              {face}'
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-2 items-center">
        <button
          className="flex-1 rounded bg-blue-600 px-3 py-2 text-sm font-semibold hover:bg-blue-500 disabled:opacity-40"
          disabled={disabled}
          onClick={scramble}
        >
          Scramble
        </button>
        <input
          type="number"
          min={1}
          max={100}
          value={scrambleMoveCount}
          onChange={e => setScrambleMoveCount(Number(e.target.value))}
          className="w-14 rounded bg-gray-700 px-2 py-2 text-sm text-center font-mono text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
          title="Number of scramble moves"
        />
        <button
          className="flex-1 rounded bg-amber-600 px-3 py-2 text-sm font-semibold hover:bg-amber-500 disabled:opacity-40"
          disabled={disabled}
          onClick={undo}
        >
          Undo
        </button>
        <button
          className="flex-1 rounded bg-red-600 px-3 py-2 text-sm font-semibold hover:bg-red-500 disabled:opacity-40"
          disabled={disabled}
          onClick={reset}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
