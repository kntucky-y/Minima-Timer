import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import { ALARM_SOUNDS, createBellSound } from "./bellSound";
import { ACCENTS, DEFAULT_ACCENT, applyAccent } from "./lib/accents";
import { createTimer } from "./lib/timer";
import { durationToMs, formatClock } from "./lib/time";
import { loadJSON, saveJSON, usePersistentState } from "./lib/storage";
import { addStats, emptyStats, lastWeek, sanitizeStats, streakOf } from "./lib/stats";
import { CUSTOM_BLURB, MODES, TECHNIQUES, freshSession, nextPhase, phaseName } from "./lib/techniques";
import Dial from "./components/Dial";
import Controls from "./components/Controls";
import AccentPicker from "./components/AccentPicker";
import DataNote from "./components/DataNote";
import DurationInput from "./components/DurationInput";
import ModeSwitch from "./components/ModeSwitch";
import Reveal from "./components/Reveal";
import TaskPanel from "./components/TaskPanel";
import TodayCard from "./components/TodayCard";
import SoundPicker from "./components/SoundPicker";
import ThemeToggle from "./components/ThemeToggle";
import Toast from "./components/Toast";
import AlarmDialog from "./components/AlarmDialog";
import { GitHubIcon, SkipIcon } from "./components/Icons";
import "./App.css";

const DEFAULT_SETTINGS = {
  mode: "pomodoro",
  accent: DEFAULT_ACCENT,
  autoStart: false,
  sound: true,
  alarmSound: "bell",
  duration: { h: "", m: "25", s: "" },
};
const SESSION_KEY = "minima:session";
const PARKED_KEY = "minima:parked";
// A run noticed this long after its end finished while nobody was watching.
const AWAY_MS = 60000;
const BASE_TITLE = "Minima-Timer";
const WORDMARK = "minima-timer";
const endTimeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

function sanitizeSettings(raw, fallback) {
  const digits = (v) => (typeof v === "string" && /^\d{0,2}$/.test(v) ? v : "");
  const duration = raw?.duration ?? fallback.duration;
  return {
    mode: MODES.some((m) => m.id === raw?.mode) ? raw.mode : fallback.mode,
    accent: ACCENTS.some((a) => a.id === raw?.accent) ? raw.accent : fallback.accent,
    autoStart: raw?.autoStart === true,
    sound: raw?.sound !== false,
    alarmSound: ALARM_SOUNDS.some((sound) => sound.id === raw?.alarmSound) ? raw.alarmSound : fallback.alarmSound,
    duration: { h: digits(duration.h), m: digits(duration.m), s: digits(duration.s) },
  };
}

function sanitizeTasks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((t) => t && typeof t.id === "string" && typeof t.title === "string" && t.title.trim())
    .slice(0, 200)
    .map((t) => ({
      id: t.id,
      title: t.title.slice(0, 120),
      minutes: Math.min(600, Math.max(1, Math.round(Number(t.minutes)) || 25)),
      done: t.done === true,
    }));
}

function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function sessionMs(session, duration) {
  if (session.mode === "task") return session.minutes * 60000;
  if (session.mode === "custom") return durationToMs(duration);
  return TECHNIQUES[session.mode][session.kind] * 60000;
}

function sanitizeStudySession(raw) {
  if (raw?.mode === "custom") return freshSession("custom");
  const technique = TECHNIQUES[raw?.mode];
  if (!technique || !["focus", "short", "long"].includes(raw.kind) || !technique[raw.kind]) return null;
  const completed = Number.isInteger(raw.completed) && raw.completed >= 0 ? Math.min(raw.completed, 999) : 0;
  return { mode: raw.mode, kind: raw.kind, completed };
}

// Each mode and each task has its own timer, kept apart under this key.
const slotOf = (session) => (session.mode === "task" ? `task:${session.taskId}` : session.mode);

// Rebuild the phase and the timer from the last visit, so a reload or a
// closed tab picks up exactly where it left off. Anything that no longer
// fits (a deleted task, another mode) starts fresh instead. `mode` is the
// study mode the session must be in.
function restoreSession(saved, settings, tasks, mode = settings.mode) {
  let session = null;
  if (saved?.session?.mode === "task") {
    const raw = saved.session;
    const task = tasks.find((t) => t.id === raw.taskId && !t.done);
    if (task) {
      const minutes = Math.min(600, Math.max(1, Math.round(Number(raw.minutes)) || task.minutes));
      const returnTo = sanitizeStudySession(raw.returnTo) ?? freshSession(settings.mode);
      session = { mode: "task", kind: "task", taskId: task.id, minutes, returnTo };
    }
  } else {
    const study = sanitizeStudySession(saved?.session);
    if (study?.mode === mode) session = study;
  }
  if (!session) return null;

  const durationMs = sessionMs(session, settings.duration);
  const raw = saved.clock ?? {};
  const remainingMs = Number.isFinite(raw.remainingMs) ? Math.min(durationMs, Math.max(0, raw.remainingMs)) : durationMs;
  let status = ["running", "paused", "finished"].includes(raw.status) ? raw.status : "idle";
  if (status === "running" && !Number.isFinite(raw.endAt)) status = "paused";
  const endAt = status === "running" ? Math.min(raw.endAt, Date.now() + remainingMs) : null;
  if (status === "paused" && remainingMs <= 0) status = "idle";
  return { session, clock: { status, durationMs, remainingMs, endAt } };
}

// Timers set aside by switching away, checked like a restored session so a
// deleted task or a bad value just drops out.
function sanitizeParked(raw, settings, tasks) {
  const parked = {};
  if (!raw || typeof raw !== "object") return parked;
  for (const [slot, entry] of Object.entries(raw)) {
    const restored = restoreSession(entry, settings, tasks, slot);
    if (!restored || slotOf(restored.session) !== slot) continue;
    const { status, remainingMs } = restored.clock;
    parked[slot] = { session: restored.session, clock: { status: status === "running" ? "paused" : status, remainingMs } };
  }
  return parked;
}

let toastSeq = 0;

function BrandMark() {
  return (
    <svg className="brand__mark" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" className="brand__track" />
      <circle cx="12" cy="12" r="9" className="brand__arc" pathLength="100" transform="rotate(-90 12 12)" />
      <circle cx="12" cy="3" r="2.4" className="brand__knob" transform="rotate(90 12 12)" />
    </svg>
  );
}

function RoundDots({ total, done, current }) {
  return (
    <div className="rounds" role="img" aria-label={`${done} of ${total} rounds done`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="rounds__dot" data-state={i < done ? "done" : i === current ? "current" : undefined} />
      ))}
    </div>
  );
}

export default function App() {
  const [settings, setSettings] = usePersistentState("minima:settings", DEFAULT_SETTINGS, sanitizeSettings);
  const [tasks, setTasks] = usePersistentState("minima:tasks", [], sanitizeTasks);
  const [saved] = useState(() => restoreSession(loadJSON(SESSION_KEY), settings, tasks));
  const [parked, setParked] = usePersistentState(PARKED_KEY, {}, (raw) => sanitizeParked(raw, settings, tasks));
  const [session, setSession] = useState(() => saved?.session ?? freshSession(settings.mode));
  const [timer] = useState(() => {
    const t = createTimer();
    if (saved) t.restore(saved.clock);
    else t.load(sessionMs(freshSession(settings.mode), settings.duration));
    return t;
  });
  const [bell] = useState(createBellSound);
  const [toast, setToast] = useState(null);
  const [alarm, setAlarm] = useState(null);
  // Bumped whenever something finishes, to replay the dial's burst.
  const [burst, setBurst] = useState(0);
  const [stats, setStats] = usePersistentState("minima:stats", emptyStats, sanitizeStats);

  const clock = useSyncExternalStore(timer.subscribe, timer.getState);
  const { status } = clock;
  const technique = TECHNIQUES[session.mode] ?? null;
  const activeTask = session.mode === "task" ? tasks.find((t) => t.id === session.taskId) : null;
  const tone = session.kind === "short" || session.kind === "long" ? "rest" : "focus";
  // Focus, custom and task time all count as focused time; breaks don't.
  const isFocusTime = tone === "focus";

  const showToast = (next) => setToast({ id: ++toastSeq, ...next });

  const goTo = (next, { autoStart = false } = {}) => {
    // A question about the old phase (like "Mark done?") no longer applies.
    setToast((current) => (current?.actions ? null : current));
    setSession(next);
    timer.load(sessionMs(next, settings.duration), { autoStart });
  };

  const unpark = (slot) =>
    setParked((p) => {
      if (!(slot in p)) return p;
      const rest = { ...p };
      delete rest[slot];
      return rest;
    });

  // Switch to another timer. The one being left is paused and set aside with
  // its phase and time left, unless it is finished for good, and the one
  // switched to comes back exactly as it was left, or fresh.
  const switchTo = (fresh, { autoStart = false, keepCurrent = true } = {}) => {
    // Pausing first ends the run, so its focus time is credited.
    timer.pause();
    const leaving = slotOf(session);
    const entering = slotOf(fresh);
    const left = timer.getState();
    const back = entering === leaving ? null : restoreSession(parked[entering], settings, tasks, fresh.mode);
    let next = fresh;
    // A task resumed from somewhere new returns there afterwards.
    if (back) next = fresh.mode === "task" ? { ...back.session, returnTo: fresh.returnTo } : back.session;

    setParked((p) => {
      const rest = { ...p };
      if (keepCurrent) rest[leaving] = { session, clock: { status: left.status, remainingMs: left.remainingMs } };
      else delete rest[leaving];
      delete rest[entering];
      return rest;
    });
    setToast((current) => (current?.actions ? null : current));
    setSession(next);
    if (back) timer.restore(back.clock);
    else timer.load(sessionMs(next, settings.duration));
    if (autoStart) timer.start();
  };

  // Leaving a task timer returns to whichever technique was on before it.
  const leaveTask = (options) => switchTo(freshSession(session.returnTo?.mode ?? settings.mode), options);

  const setDone = (task, done) => {
    if (task.done !== done) setStats((s) => addStats(s, { tasksDone: done ? 1 : -1 }));
    if (done) unpark(`task:${task.id}`);
    setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, done } : t)));
  };

  const finishTask = (task) => {
    const spare = clock.status === "finished" ? 0 : timer.getState().seconds;
    setBurst((n) => n + 1);
    setDone(task, true);
    leaveTask({ keepCurrent: false });
    showToast({
      message: spare > 0 ? `“${task.title}” done with ${formatClock(spare)} to spare.` : `“${task.title}” is done. Nice.`,
    });
  };

  const handleComplete = useEffectEvent(({ lateMs }) => {
    // Nobody heard a bell that rang while the page was closed, so skip it
    // and don't start the next phase without them either.
    const away = lateMs > AWAY_MS;
    if (!away) setBurst((n) => n + 1);
    if (settings.sound && !away) {
      const message = session.mode === "task"
        ? "Your task timer is complete."
        : session.kind === "focus"
          ? "Your focus session is complete."
          : session.kind === "short" || session.kind === "long"
            ? "Your break is over."
            : "Your timer is complete.";
      setAlarm({ id: ++toastSeq, message });
    }

    if (session.mode === "task") {
      const task = tasks.find((t) => t.id === session.taskId);
      if (!task) return;
      showToast({
        message: away ? `Time ran out for “${task.title}” while you were away.` : `Time's up for “${task.title}”.`,
        actions: [
          { label: "Mark done", onClick: () => finishTask(task) },
          {
            label: "+5 min",
            onClick: () => {
              setToast(null);
              goTo({ ...session, minutes: 5 }, { autoStart: true });
            },
          },
        ],
      });
      return;
    }

    if (!technique) {
      showToast({ message: away ? "Time ran out while you were away." : "Time's up." });
      return;
    }
    if (session.kind === "focus") setStats((s) => addStats(s, { rounds: 1 }));
    const next = nextPhase(technique, session);
    goTo(next, { autoStart: settings.autoStart && !away });
    const breakText = `${technique[next.kind]} min ${next.kind === "long" ? "long " : ""}break`;
    let message;
    if (away) {
      message =
        next.kind === "focus"
          ? "Your break ended while you were away. Ready for the next round?"
          : `Your focus round ended while you were away. Up next: a ${breakText}.`;
    } else {
      message = next.kind === "focus" ? "Break's over. Ready for the next round?" : `Nice work. Take a ${breakText}.`;
    }
    showToast({ tone: next.kind === "focus" ? "focus" : "rest", message });
  });

  // The timer reports each run as it ends (pause, skip, finish or switch),
  // before the session changes, so the time lands on the phase it belongs to.
  const handleRun = useEffectEvent((ms) => {
    if (isFocusTime) setStats((s) => addStats(s, { focusMs: ms }));
  });

  useEffect(() => {
    timer.setHandlers({ onComplete: (info) => handleComplete(info), onRun: (ms) => handleRun(ms) });
    // A run restored from the last visit may have ended while the page was closed.
    timer.sync();
    const onVisible = () => timer.sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [timer]);

  useEffect(() => {
    if (!alarm) return undefined;
    try {
      return bell.loopSound(settings.alarmSound);
    } catch (error) {
      console.warn("Could not play alarm sound:", error);
      return undefined;
    }
  }, [alarm, bell, settings.alarmSound]);

  const selectMode = (mode) => {
    setSettings((s) => ({ ...s, mode }));
    switchTo(freshSession(mode));
  };

  // Editing the duration previews it on the dial straight away.
  const changeDuration = (duration) => {
    setSettings((s) => ({ ...s, duration }));
    timer.load(durationToMs(duration));
  };

  const toggle = () => {
    if (status === "running") return timer.pause();
    bell.unlock();
    timer.start();
  };

  const addTask = ({ title, minutes }) => setTasks((list) => [...list, { id: newId(), title, minutes, done: false }]);

  const startTask = (task) => {
    if (task.id === activeTask?.id && status !== "finished") return toggle();
    bell.unlock();
    setToast(null);
    const returnTo = session.mode === "task" ? session.returnTo : session;
    switchTo({ mode: "task", kind: "task", taskId: task.id, minutes: task.minutes, returnTo }, { autoStart: true });
  };

  const toggleDone = (task) => {
    if (task.id === activeTask?.id && !task.done) return finishTask(task);
    setDone(task, !task.done);
  };

  const deleteTask = (task) => {
    if (task.id === activeTask?.id) leaveTask({ keepCurrent: false });
    unpark(`task:${task.id}`);
    setTasks((list) => list.filter((t) => t.id !== task.id));
  };

  // Space starts or pauses from anywhere except controls that use it themselves.
  const handleKey = useEffectEvent((event) => {
    if (event.code !== "Space" || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.closest?.("input, textarea, select, button, a, label, [contenteditable]")) return;
    event.preventDefault();
    toggle();
  });

  useEffect(() => {
    const onKey = (event) => handleKey(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // index.html set the saved color before paint; this keeps it in step.
  useEffect(() => applyAccent(settings.accent), [settings.accent]);

  const { remainingMs, endAt } = clock;
  useEffect(() => {
    saveJSON(SESSION_KEY, { session, clock: { status, remainingMs, endAt } });
  }, [session, status, remainingMs, endAt]);

  const skip = () => goTo(nextPhase(technique, session), { autoStart: settings.autoStart });

  let label = "Timer";
  if (technique) label = phaseName(technique, session.kind);
  else if (status === "finished") label = "Time's up";
  else if (activeTask) label = "Task";

  // Keep the countdown visible from other tabs while studying elsewhere.
  useEffect(() => {
    if (status === "running") document.title = `${formatClock(clock.seconds)} · ${label}`;
    else if (status === "paused") document.title = `Paused ${formatClock(clock.seconds)} · ${label}`;
    else if (status === "finished") document.title = `Time's up · ${BASE_TITLE}`;
    else document.title = BASE_TITLE;
  }, [status, clock.seconds, label]);

  let sublabel = null;
  if (status === "running") sublabel = `Ends ${endTimeFormat.format(clock.endAt)}`;
  else if (status === "paused") sublabel = "Paused";
  else if (technique && !technique.longEvery) {
    sublabel = session.kind === "focus" ? `Session ${session.completed + 1}` : `Session ${session.completed} done`;
  }

  let rounds = null;
  if (technique?.longEvery) {
    const n = technique.longEvery;
    const done = session.kind === "focus" ? session.completed % n : ((session.completed - 1) % n) + 1;
    rounds = <RoundDots total={n} done={done} current={session.kind === "focus" ? done : -1} />;
  }

  // What the task list and mode switch show for timers set aside.
  const parkedTasks = {};
  const pausedModes = [];
  for (const { session: s, clock: c } of Object.values(parked)) {
    if (s.mode === "task") {
      parkedTasks[s.taskId] = {
        status: c.status,
        durationMs: s.minutes * 60000,
        remainingMs: c.remainingMs,
        endAt: null,
        seconds: Math.ceil(c.remainingMs / 1000),
      };
    } else if (c.status === "paused") pausedModes.push(s.mode);
  }

  const durationMs = sessionMs(session, settings.duration);
  // Include the run in progress so the total grows while the timer runs.
  const liveFocusMs =
    stats.focusMs + (isFocusTime && status === "running" ? Math.max(0, clock.remainingMs - clock.seconds * 1000) : 0);

  return (
    <div className="app">
      <header className="topbar enter" style={{ "--i": 0 }}>
        <a className="brand" href="/" aria-label="Minima Timer home">
          <BrandMark />
          <span className="brand__word" aria-hidden="true">
            {WORDMARK.split("").map((char, i) => (
              <span key={i} style={{ "--i": i }}>
                {char}
              </span>
            ))}
          </span>
        </a>
        <div className="topbar__actions">
          <AccentPicker value={settings.accent} onChange={(accent) => setSettings((s) => ({ ...s, accent }))} />
          <SoundPicker
            value={settings.alarmSound}
            onChange={(alarmSound) => setSettings((s) => ({ ...s, alarmSound }))}
            onPreview={() => bell.playSound(settings.alarmSound)}
            muted={!settings.sound}
            onToggleMute={() => setSettings((s) => ({ ...s, sound: !s.sound }))}
          />
          <ThemeToggle />
        </div>
      </header>

      <main className="layout">
        <section className="stage" data-tone={tone} aria-label="Timer">
          <div className="stage__head enter" style={{ "--i": 1 }}>
            <ModeSwitch value={session.mode} onChange={selectMode} paused={pausedModes} />
            {activeTask ? (
              <div key="task" className="now-task">
                <p className="now-task__text">
                  <span className="now-task__label">Working on</span>
                  <span className="now-task__title">{activeTask.title}</span>
                </p>
                <button type="button" className="link-btn" onClick={leaveTask}>
                  Back to {MODES.find((m) => m.id === (session.returnTo?.mode ?? settings.mode))?.name}
                </button>
              </div>
            ) : (
              <p key={session.mode} className="mode-blurb">
                {technique ? technique.blurb : CUSTOM_BLURB}
              </p>
            )}
          </div>

          <div className="enter enter--dial" style={{ "--i": 2 }}>
            <Dial
              status={status}
              durationMs={clock.durationMs}
              remainingMs={clock.remainingMs}
              endAt={clock.endAt}
              seconds={clock.seconds}
              label={label}
              sublabel={sublabel}
              tone={tone}
              burst={burst}
            >
              {rounds}
            </Dial>
          </div>

          <div className="enter" style={{ "--i": 3 }}>
            <Controls
              status={status}
              canStart={durationMs > 0}
              onToggle={toggle}
              onReset={() => timer.reset()}
              extra={
                technique && (
                  <button
                    type="button"
                    className="icon-btn icon-btn--lg"
                    onClick={skip}
                    aria-label={session.kind === "focus" ? "Skip to break" : "Skip to focus"}
                    title={session.kind === "focus" ? "Skip to break" : "Skip to focus"}
                  >
                    <SkipIcon />
                  </button>
                )
              }
            />
          </div>

          <div className="enter" style={{ "--i": 4 }}>
            {technique ? (
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoStart}
                className="switch"
                onClick={() => setSettings((s) => ({ ...s, autoStart: !s.autoStart }))}
              >
                <span className="switch__track" aria-hidden="true">
                  <span className="switch__thumb" />
                </span>
                Start the next phase automatically
              </button>
            ) : session.mode === "custom" ? (
              <DurationInput
                value={settings.duration}
                onChange={changeDuration}
                disabled={status === "running" || status === "paused"}
              />
            ) : null}
          </div>

          <p className="hint enter" style={{ "--i": 5 }}>
            Press <kbd>Space</kbd> to start or pause
          </p>
        </section>

        <aside className="side">
          <Reveal delay={240}>
            <TaskPanel
              tasks={tasks}
              activeId={activeTask?.id}
              clock={clock}
              parked={parkedTasks}
              onAdd={addTask}
              onStart={startTask}
              onToggleDone={toggleDone}
              onDelete={deleteTask}
              onClearDone={() => setTasks((list) => list.filter((t) => !t.done))}
            />
          </Reveal>
          <Reveal delay={340}>
            <TodayCard
              focusMs={liveFocusMs}
              rounds={stats.rounds}
              tasksDone={stats.tasksDone}
              week={lastWeek(stats, liveFocusMs)}
              streak={streakOf(stats, liveFocusMs)}
            />
          </Reveal>
        </aside>
      </main>

      <footer className="site-footer">
        <DataNote />
        <p className="credit">
          Made by{" "}
          <a className="credit__link" href="https://github.com/kntucky-y" target="_blank" rel="noreferrer">
            <GitHubIcon size={14} />
            kntucky-y
          </a>
        </p>
      </footer>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
      <AlarmDialog message={alarm?.message} onStop={() => setAlarm(null)} />
    </div>
  );
}
