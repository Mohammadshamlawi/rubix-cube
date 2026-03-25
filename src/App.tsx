import { lazy, Suspense } from 'react';
import { ControlPanel } from './components/ui/ControlPanel';
import { ConfigPanel } from './components/ui/ConfigPanel';
import { SolverPanel } from './components/ui/SolverPanel';
import { KeyBindings } from './components/ui/KeyBindings';
import { Joystick } from './components/ui/Joystick';

const Scene = lazy(() => import('./components/Scene').then(m => ({ default: m.Scene })));

function App() {
  return (
    <div className="flex h-screen w-screen bg-gray-900 text-white">
      <div className="relative flex-1">
        <Suspense><Scene /></Suspense>
        <Joystick />
      </div>
      <div className="w-80 shrink-0 overflow-y-auto border-l border-gray-700 bg-gray-800 p-4 space-y-6">
        <ConfigPanel />
        <hr className="border-gray-700" />
        <ControlPanel />
        <hr className="border-gray-700" />
        <SolverPanel />
      </div>
      <KeyBindings />
    </div>
  );
}

export default App;
