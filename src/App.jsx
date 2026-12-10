import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import { createBellSound } from "./bellSound";
import { createTimer } from "./lib/timer";
import { durationToMs } from "./lib/time";
import { usePersistentState } from "./lib/storage";
import { CUSTOM_BLURB, MODES, TECHNIQUES, freshSession, nextPhase, phaseName } from "./lib/techniques";
import Dial from "./components/Dial";
import Controls from "./components/Controls";
import DurationInput from "./components/DurationInput";
import ModeSwitch from "./components/ModeSwitch";
import ThemeToggle from "./components/ThemeToggle";
import Toast from "./components/Toast";
import { SkipIcon } from "./components/Icons";
import "./App.css";

const DEFAULT_SETTINGS = { mode: "pomodoro", autoStart: false, duration: { h: "", m: "25", s: "" } };
const endTimeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

function sanitizeSettings(raw, fallback) {
  const digits = (v) => (typeof v === "string" && /^\d{0,2}$/.test(v) ? v : "");
  const duration = raw?.duration ?? fallback.duration;
  return {
    mode: MODES.some((m) => m.id === raw?.mode) ? raw.mode : fallback.mode,
    autoStart: raw?.autoStart === true,
    duration: { h: digits(duration.h), m: digits(duration.m), s: digits(duration.s) },
  };
}

function sessionMs(session, duration) {
  if (session.mode === "custom") return durationToMs(duration);
  return TECHNIQUES[session.mode][session.kind] * 60000;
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
  const [session, setSession] = useState(() => freshSession(settings.mode));
  const [timer] = useState(() => {
    const t = createTimer();
    t.load(sessionMs(freshSession(settings.mode), settings.duration));
    return t;
  });
  const [bell] = useState(createBellSound);
  const [toast, setToast] = useState(null);

  const clock = useSyncExternalStore(timer.subscribe, timer.getState);
  const { status } = clock;
  const technique = TECHNIQUES[session.mode] ?? null;
  const tone = session.kind === "short" || session.kind === "long" ? "rest" : "focus";

  const showToast = (next) => setToast({ id: ++toastSeq, ...next });

  const goTo = (next, { autoStart = false } = {}) => {
    setSession(next);
    timer.load(sessionMs(next, settings.duration), { autoStart });
  };

  const handleComplete = useEffectEvent(() => {
    try {
      bell.playBellSound();
    } catch (error) {
      console.warn("Could not play notification sound:", error);
    }

    if (!technique) {
      showToast({ message: "Time's up." });
      return;
    }
    const next = nextPhase(technique, session);
    goTo(next, { autoStart: settings.autoStart });
    showToast({
      tone: next.kind === "focus" ? "focus" : "rest",
      message:
        next.kind === "focus"
          ? "Break's over. Ready for the next round?"
          : `Nice work. Take a ${technique[next.kind]} min ${next.kind === "long" ? "long " : ""}break.`,
    });
  });

  useEffect(() => {
    timer.setHandlers({ onComplete: () => handleComplete() });
    const onVisible = () => timer.sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [timer]);

  const selectMode = (mode) => {
    setSettings((s) => ({ ...s, mode }));
    goTo(freshSession(mode));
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

  const skip = () => goTo(nextPhase(technique, session), { autoStart: settings.autoStart });

  const label = technique ? phaseName(technique, session.kind) : status === "finished" ? "Time's up" : "Timer";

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

  const durationMs = sessionMs(session, settings.duration);

  return (
    <div className="app">
      <header className="topbar enter" style={{ "--i": 0 }}>
        <a className="brand" href="/" aria-label="Minima Timer home">
          <BrandMark />
          <span>minima</span>
        </a>
        <div className="topbar__actions">
          <ThemeToggle />
        </div>
      </header>

      <main className="layout">
        <section className="stage" data-tone={tone} aria-label="Timer">
          <div className="stage__head enter" style={{ "--i": 1 }}>
            <ModeSwitch value={session.mode} onChange={selectMode} />
            <p key={session.mode} className="mode-blurb">
              {technique ? technique.blurb : CUSTOM_BLURB}
            </p>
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
            ) : (
              <DurationInput
                value={settings.duration}
                onChange={changeDuration}
                disabled={status === "running" || status === "paused"}
              />
            )}
          </div>
        </section>
      </main>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
