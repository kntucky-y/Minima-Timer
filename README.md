<div align="center">

<img src=".github/readme/hero.webp" width="100%" alt="minima-timer: a calm study timer with Pomodoro, task time limits and a draining dial" />

<br />

<a href="https://minima-timer.dcism.org/"><img alt="Live site" src="https://img.shields.io/badge/live-minima--timer.dcism.org-f4f4f5?style=flat-square&labelColor=111113" /></a>
<img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&labelColor=111113&logo=react&logoColor=white" />
<img alt="Vite" src="https://img.shields.io/badge/Vite-rolldown-646cff?style=flat-square&labelColor=111113&logo=vite&logoColor=white" />
<img alt="MIT license" src="https://img.shields.io/badge/license-MIT-a1a1aa?style=flat-square&labelColor=111113" />

</div>

<br />

**minima-timer** is a calm study timer that stays out of the way. Pick a technique such as
Pomodoro, or set your own time, and one dial drains clockwise as the time runs down. Give your
tasks time limits, switch between them without losing time, pick a soft color for the timer,
and see how much you focused this week. When time is up, a soft bell plays. Everything is saved
in your browser, so a reload picks up right where you left off.

## Screenshots

<p align="center">
  <img src=".github/readme/dark-pomodoro.webp" width="50%" alt="minima-timer in the dark theme, partway through a Pomodoro focus round" /><!--
  --><img src=".github/readme/light-tasks.webp" width="50%" alt="minima-timer in the light theme, running a task while another task and a Pomodoro wait paused" />
</p>

## Features

- **Study techniques.** Pomodoro (25/5, with a 15 minute break every fourth round), 52/17 and
  90/20 cycle between focus and breaks on their own. Skip a phase, or have the next one start
  automatically
- **Custom timer** with hours, minutes and seconds, plus quick picks from 5 minutes to an hour
- **Tasks with time limits.** Add a task, give it minutes, and press play to run its timer.
  When time is up, mark it done or add five minutes
- **Switch without losing time.** Every mode and every task keeps its own timer. Switching away
  pauses the one you leave, and coming back picks it up where it stopped. Paused tasks show
  their time left, and a dot marks a mode with a paused timer
- **Today and this week.** Focused time, finished rounds and tasks done for today, a bar chart
  of the last seven days, and a streak once you focus on more than one day in a row
- **Timer colors.** Ten muted palettes (Sage, Mist, Lilac, Rose, Moss, Graphite, Peach, Butter,
  Periwinkle and Mint), each checked for WCAG AA contrast in both themes
- **A smooth dial on any device.** The ring starts full and drains clockwise from 12 o'clock.
  It is painted with `requestAnimationFrame` and skips repaints too small to see, so slow
  phones stay smooth
- **No drift.** Remaining time is computed from timestamps rather than by counting ticks, so a
  busy or background tab does not slow the clock down
- **Light and dark themes** that follow your system, with a toggle that remembers your choice
- **Keyboard friendly.** Press Space to start or pause; the countdown also shows in the tab title
- **Customisable alarm sounds.** Choose a classic bell, double chime or digital beep, and preview
  your choice. Sounds are generated with the Web Audio API, so there are no audio files to load.
  Open the speaker menu to mute or unmute them
- **Picks up where you left off.** The running timer, your mode and color, tasks, a half-typed
  task and your focus history are kept in `localStorage`. A round that ends while the page is
  closed is still counted. Nothing leaves your browser, and a footer button clears it all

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
src/components/SoundPicker.jsx  alarm sound picker
src/lib/timer.js       wall-clock countdown engine, outside React
src/lib/techniques.js  study techniques and phase order
src/lib/stats.js       today's totals and 60 days of focus history
src/lib/accents.js     timer color list
src/lib/storage.js     localStorage helpers
src/lib/time.js        time formatting
src/components/        Dial, Controls, ModeSwitch, TaskPanel, TodayCard and friends
```

## Made by

<a href="https://github.com/kntucky-y"><img src="https://github.com/kntucky-y.png?size=128" width="64" height="64" alt="kntucky-y on GitHub" /></a>

**Kent Jester Gatchalian** ([@kntucky-y](https://github.com/kntucky-y))

## License

minima-timer is open source under the [MIT License](LICENSE). You may use, change and share it, as
long as you keep the copyright notice.

© 2025-2027 Kent Jester Gatchalian
