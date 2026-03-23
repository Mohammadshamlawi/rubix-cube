import { useCubeStore } from '../../store/cubeStore';
import type { FaceColors } from '../../models/CubeConfig';

const FACE_LABELS: { key: keyof FaceColors; label: string }[] = [
  { key: 'right', label: 'Right (+X)' },
  { key: 'left', label: 'Left (-X)' },
  { key: 'top', label: 'Top (+Y)' },
  { key: 'bottom', label: 'Bottom (-Y)' },
  { key: 'front', label: 'Front (+Z)' },
  { key: 'back', label: 'Back (-Z)' },
];

export function ConfigPanel() {
  const config = useCubeStore(s => s.config);
  const setConfig = useCubeStore(s => s.setConfig);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Configuration</h2>

      {/* Dimensions */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium text-gray-400">Dimensions</h3>
        {(['x', 'y', 'z'] as const).map(axis => (
          <label key={axis} className="flex items-center gap-2 text-sm">
            <span className="w-6 uppercase">{axis}</span>
            <input
              type="range"
              min={2}
              max={6}
              value={config.dimensions[axis]}
              onChange={e =>
                setConfig({
                  dimensions: { ...config.dimensions, [axis]: Number(e.target.value) },
                })
              }
              className="flex-1"
            />
            <span className="w-4 text-center">{config.dimensions[axis]}</span>
          </label>
        ))}
      </div>

      {/* Face Colors */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium text-gray-400">Face Colors</h3>
        <div className="grid grid-cols-2 gap-2">
          {FACE_LABELS.map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 text-xs">
              <input
                type="color"
                value={config.faceColors[key]}
                onChange={e =>
                  setConfig({
                    faceColors: { ...config.faceColors, [key]: e.target.value },
                  })
                }
                className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Animation Speed */}
      <label className="block space-y-1">
        <span className="text-sm text-gray-400">Animation Speed: {config.animationSpeed}ms</span>
        <input
          type="range"
          min={100}
          max={1000}
          step={50}
          value={config.animationSpeed}
          onChange={e => setConfig({ animationSpeed: Number(e.target.value) })}
          className="w-full"
        />
      </label>

      {/* Cubie Size */}
      <label className="block space-y-1">
        <span className="text-sm text-gray-400">Cubie Size: {config.cubieSize.toFixed(2)}</span>
        <input
          type="range"
          min={0.5}
          max={1.0}
          step={0.05}
          value={config.cubieSize}
          onChange={e => setConfig({ cubieSize: Number(e.target.value) })}
          className="w-full"
        />
      </label>

      {/* Gap */}
      <label className="block space-y-1">
        <span className="text-sm text-gray-400">Gap: {config.gap.toFixed(2)}</span>
        <input
          type="range"
          min={0}
          max={0.2}
          step={0.01}
          value={config.gap}
          onChange={e => setConfig({ gap: Number(e.target.value) })}
          className="w-full"
        />
      </label>
    </div>
  );
}
