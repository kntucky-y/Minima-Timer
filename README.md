<div align="center">

<img src=".github/readme/banner.webp" width="100%" alt="Minima Timer: a calm study timer with Pomodoro, task time limits and a draining dial" />

<br />

<a href="https://minima-timer.dcism.org/"><img alt="Live site" src="https://img.shields.io/badge/live-minima--timer.dcism.org-f4f4f5?style=flat-square&labelColor=111113" /></a>
<img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&labelColor=111113&logo=react&logoColor=white" />
<img alt="Vite" src="https://img.shields.io/badge/Vite-rolldown-646cff?style=flat-square&labelColor=111113&logo=vite&logoColor=white" />
<img alt="MIT license" src="https://img.shields.io/badge/license-MIT-a1a1aa?style=flat-square&labelColor=111113" />

</div>

<br />

**Minima Timer** is a calm study timer that stays out of the way. Pick a technique such as
Pomodoro, or set your own time, and one dial drains clockwise as the time runs down. Give your
tasks time limits, and keep track of how much you focused today. When time is up, a soft bell
plays.

## Screenshots

<p align="center">
  <img src=".github/readme/dark.webp" width="50%" alt="Minima Timer in the dark theme, partway through a Pomodoro focus round" /><!--
  --><img src=".github/readme/light.webp" width="50%" alt="Minima Timer in the light theme, running a timer for a task" />
</p>

## Features

- **Study techniques.** Pomodoro (25/5, with a 15 minute break every fourth round), 52/17 and
  90/20 cycle between focus and breaks on their own. Skip a phase, or have the next one start
  automatically
- **Custom timer** with hours, minutes and seconds, plus quick picks from 5 minutes to an hour
- **Tasks with time limits.** Add a task, give it minutes, and press play to run its timer.
  When time is up, mark it done or add five minutes
- **Today at a glance.** Focused time, finished rounds and tasks done, reset at midnight
- **A smooth dial on any device.** The ring starts full and drains clockwise from 12 o'clock.
  It is painted with `requestAnimationFrame` and skips repaints too small to see, so slow
  phones stay smooth
- **No drift.** Remaining time is computed from timestamps rather than by counting ticks, so a
  busy or background tab does not slow the clock down
- **Light and dark themes** that follow your system, with a toggle that remembers your choice
- **Keyboard friendly.** Press Space to start or pause; the countdown also shows in the tab title
- **A synthesised bell.** Three short sine "tings" generated with the Web Audio API, so there is
  no audio file to load. Mute it from the header
- **Remembers your setup.** Mode, settings, tasks and today's totals are kept in `localStorage`

## Getting started

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

> [!NOTE]
> The bell uses the Web Audio API. Browsers only allow audio after a user gesture, so the bell
> is unlocked when you first press Start.

## Project structure

```text
src/App.jsx            app state: modes, tasks, stats and wiring
src/App.css            component styles
src/index.css          design tokens for both themes, base styles
src/bellSound.js       Web Audio bell
src/lib/timer.js       wall-clock countdown engine, outside React
src/lib/techniques.js  study techniques and phase order
src/lib/stats.js       today's totals
src/lib/storage.js     localStorage helpers
src/lib/time.js        time formatting
src/components/        Dial, Controls, ModeSwitch, TaskPanel, TodayCard and friends
```

## License

[MIT](LICENSE) © 2026 Kent Jester Gatchalian

<br />

<p align="center"><sub>Built in Cebu by <a href="https://github.com/kntucky-y">Kent Jester Gatchalian</a></sub></p>
