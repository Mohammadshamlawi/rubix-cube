import { useEffect, useRef } from 'react';
import { useCubeStore } from '../../store/cubeStore';
import type { SolverState } from '../../models/Moves';

const STATUS_LABEL: Record<SolverState, string> = {
  idle: 'Ready',
  solving: 'Solving...',
  paused: 'Paused',
};

const STATUS_CLASS: Record<SolverState, string> = {
  idle: 'bg-gray-600 text-gray-300',
  solving: 'bg-green-600/80 text-green-100 animate-pulse',
  paused: 'bg-amber-600/80 text-amber-100',
};

export function SolverPanel() {
  const solverState = useCubeStore(s => s.solverState);
  const solverType = useCubeStore(s => s.solverType);
  const solverMoves = useCubeStore(s => s.solverMoves);
  const solverProgress = useCubeStore(s => s.solverProgress);
  const moveHistory = useCubeStore(s => s.moveHistory);
  const dimensions = useCubeStore(s => s.config.dimensions);
  const isAnimating = useCubeStore(s => s.isAnimating);
  const moveQueue = useCubeStore(s => s.moveQueue);
  const startSolve = useCubeStore(s => s.startSolve);
  const stopSolve = useCubeStore(s => s.stopSolve);
  const pauseSolve = useCubeStore(s => s.pauseSolve);
  const resumeSolve = useCubeStore(s => s.resumeSolve);
  const stepForward = useCubeStore(s => s.stepForward);
  const stepBack = useCubeStore(s => s.stepBack);
  const setSolverType = useCubeStore(s => s.setSolverType);

  const is3x3 = dimensions.x === 3 && dimensions.y === 3 && dimensions.z === 3;

  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [solverProgress]);

  const totalMoves = solverMoves.length;
  const doneCount = solverMoves.filter(m => m.status === 'done').length;
  const allDone = totalMoves > 0 && doneCount === totalMoves;
  const progressPct = totalMoves > 0 ? (doneCount / totalMoves) * 100 : 0;

  const canSolve = solverState === 'idle' && !allDone && (
    solverType === 'algorithm' ? is3x3 : moveHistory.length > 0
  );

  const statusLabel = allDone && solverState === 'idle' ? 'Solved!' : STATUS_LABEL[solverState];
  const statusClass = allDone && solverState === 'idle' ? 'bg-green-600/80 text-green-100' : STATUS_CLASS[solverState];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Solver</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}>
          {statusLabel}
        </span>
      </div>

      <div className="flex gap-1 rounded-lg bg-gray-800 p-0.5">
        <button
          className={`flex-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
            solverType === 'algorithm'
              ? 'bg-gray-600 text-white'
              : 'text-gray-400 hover:text-gray-200'
          } ${!is3x3 ? 'opacity-40 cursor-not-allowed' : ''}`}
          onClick={() => is3x3 && setSolverType('algorithm')}
          disabled={solverState !== 'idle'}
        >
          Algorithm
        </button>
        <button
          className={`flex-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
            solverType === 'history'
              ? 'bg-gray-600 text-white'
              : 'text-gray-400 hover:text-gray-200'
          }`}
          onClick={() => setSolverType('history')}
          disabled={solverState !== 'idle'}
        >
          History
        </button>
      </div>

      <div className="flex gap-2">
        {solverState === 'idle' && (
          <button
            className="flex-1 rounded bg-green-600 px-3 py-2 text-sm font-semibold hover:bg-green-500 disabled:opacity-40 disabled:hover:bg-green-600"
            disabled={!canSolve}
            onClick={startSolve}
          >
            Solve
          </button>
        )}
        {solverState === 'solving' && (
          <button
            className="flex-1 rounded bg-amber-600 px-3 py-2 text-sm font-semibold hover:bg-amber-500"
            onClick={pauseSolve}
          >
            Pause
          </button>
        )}
        {solverState === 'paused' && (
          <button
            className="flex-1 rounded bg-green-600 px-3 py-2 text-sm font-semibold hover:bg-green-500"
            onClick={resumeSolve}
          >
            Resume
          </button>
        )}
        {(solverState === 'solving' || solverState === 'paused') && (
          <button
            className="flex-1 rounded bg-red-600 px-3 py-2 text-sm font-semibold hover:bg-red-500"
            onClick={stopSolve}
          >
            Stop
          </button>
        )}
      </div>

      {solverState === 'paused' && (
        <div className="flex gap-2">
          <button
            className="flex-1 rounded bg-gray-600 px-3 py-2 text-sm font-semibold hover:bg-gray-500 disabled:opacity-40 disabled:hover:bg-gray-600"
            disabled={isAnimating || !solverMoves[solverProgress] || solverMoves[solverProgress].status !== 'done'}
            onClick={stepBack}
          >
            &#9664; Back
          </button>
          <button
            className="flex-1 rounded bg-gray-600 px-3 py-2 text-sm font-semibold hover:bg-gray-500 disabled:opacity-40 disabled:hover:bg-gray-600"
            disabled={isAnimating || moveQueue.length === 0}
            onClick={stepForward}
          >
            Forward &#9654;
          </button>
        </div>
      )}

      {totalMoves > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Move {Math.min(doneCount + (allDone ? 0 : 1), totalMoves)} of {totalMoves}</span>
            <span>{Math.round(progressPct)}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-gray-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-green-500 transition-all duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {totalMoves > 0 && (
        <div className="max-h-48 overflow-y-auto rounded-lg bg-gray-900/50 p-2 space-y-0.5 scrollbar-thin">
          {solverMoves.map((sm, i) => {
            const isActive = sm.status === 'active';
            const isDone = sm.status === 'done';
            return (
              <div
                key={i}
                ref={isActive ? activeRef : undefined}
                className={`flex items-center gap-2 rounded px-2 py-1 font-mono text-sm transition-colors ${
                  isActive
                    ? 'bg-gray-700/60 border-l-2 border-green-400 text-white'
                    : isDone
                      ? 'text-gray-500 border-l-2 border-transparent'
                      : 'text-gray-400 border-l-2 border-transparent'
                }`}
              >
                <span className="w-4 shrink-0 text-center text-xs">
                  {isDone && <span className="text-green-500">&#10003;</span>}
                  {isActive && <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />}
                  {sm.status === 'pending' && <span className="inline-block h-1.5 w-1.5 rounded-full border border-gray-600" />}
                </span>
                <span className="text-xs text-gray-600 w-5 shrink-0 text-right">{i + 1}.</span>
                <span className={isActive ? 'font-semibold' : ''}>{sm.notation}</span>
              </div>
            );
          })}
        </div>
      )}

      {totalMoves === 0 && solverState === 'idle' && (
        <p className="text-xs text-gray-500 text-center py-2">
          {solverType === 'history' && moveHistory.length === 0
            ? 'Scramble the cube first, then solve it.'
            : solverType === 'algorithm' && !is3x3
              ? 'Algorithm solver only supports 3x3x3 cubes.'
              : 'Click Solve to begin.'}
        </p>
      )}
    </div>
  );
}
