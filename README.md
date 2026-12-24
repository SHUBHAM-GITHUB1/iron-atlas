# IronAtlas

IronAtlas is a responsive, browser-based hypertrophy training dashboard for planning workouts, logging sessions, and tracking strength and physique progress.

It is a fully client-side application: workout data, preferences, active sessions, and body metrics are stored in the browser.

## Features

- **Training dashboard** with today's workout schedule, muscle recovery overview, workout preview, and recent sessions
- **Workout plan builder** with editable workout days, exercises, sets, reps, RIR targets, rest periods, and supersets
- **Built-in workout templates** for common splits
- **Live workout logger** with set completion, rest timer, rest pause controls, exercise swapping, and plate calculations
- **Exercise library** with search, muscle and equipment filters, custom exercise creation, animated form demos, and exercise history
- **Progress tracking** with strength curves, estimated 1RM data, session history, body measurements, and workout volume
- **Training tools** including a plate calculator, 1RM calculator, TDEE calculator, macro split planner, and body map
- **Quick command palette** available with `Ctrl+K` or `Cmd+K`
- **Dark and light themes** plus kilogram/pound display preferences
- **JSON backup and restore** for exporting and importing local app data

## Tech Stack

- React 19
- TypeScript
- Vite 6
- Tailwind CSS 4
- Framer Motion
- Recharts
- Lucide React

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Vite will print the local development URL, normally `http://localhost:5173`.

### Production Build

```bash
npm run build
```

The production-ready files are generated in `dist/`.

### Preview the Production Build

```bash
npm run preview
```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check the project and create a production build |
| `npm run preview` | Serve the production build locally |

## Project Structure

```text
src/
  components/       UI views, modals, charts, workout logger, and tools
  data/             Built-in exercises, workout templates, and sample history
  utils/            Calculations and shared helpers
  App.tsx           Application state, navigation, persistence, and view composition
  main.tsx          React entry point
  index.css         Global styles and theme variables
public/
  images/           Static training and split imagery
```

## Data Storage and Backups

IronAtlas stores its state in `localStorage` under the key `iron_atlas_state_v1`.

Use **Settings & Backup** in the app to export the current state as JSON or import an existing backup. Local storage is browser-specific, so export a backup before clearing browser data or changing devices.

On first use, the app initializes with sample plans and history where appropriate. These can be removed or replaced through the app state and settings.

## Development Notes

- The app is designed for desktop and mobile layouts.
- Workout timers are based on wall-clock timestamps so they remain reasonably accurate if the tab is throttled or minimized.
- There is no backend or authentication layer; all persistent data stays in the user's browser.
