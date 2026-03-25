# 3D Rubik's Cube

An interactive 3D Rubik's Cube built with React, TypeScript, and Three.js. Fully configurable dimensions, colors, and animations — all running in the browser.

## Tech Stack

- **React 19** + **Vite** + **TypeScript**
- **Three.js** via `@react-three/fiber` and `@react-three/drei`
- **TailwindCSS** for UI styling
- **Zustand** for state management
- **jeasings** for smooth rotation animations

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start development server with HMR |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## Features

- Configurable cube dimensions (2×2×2 up to 6×6×6, including non-cubic like 2×3×4)
- Customizable face colors, cubie size, gap, and animation speed
- Keyboard controls using standard Rubik's notation (R, L, U, D, F, B + Shift for counterclockwise)
- Scramble, reset, and undo support
- Orbit camera controls for viewing from any angle

## Project Structure

```
src/
├── components/       # Scene, cube, cubie, camera controls
│   └── ui/           # Control panel, config panel, key bindings
├── store/            # Zustand store for cube state
├── models/           # Config types, state types, move definitions
└── utils/            # Cube builder, rotation engine, color resolver
```

## License

[MIT](LICENSE)
