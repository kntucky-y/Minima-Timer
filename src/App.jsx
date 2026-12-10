import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { createBellSound } from "./bellSound";
import { createTimer } from "./lib/timer";
import { durationToMs } from "./lib/time";
import Dial from "./components/Dial";
import Controls from "./components/Controls";
import DurationInput from "./components/DurationInput";
import ThemeToggle from "./components/ThemeToggle";
import "./App.css";

const INITIAL_DURATION = { h: "", m: "25", s: "" };
const endTimeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

function BrandMark() {
  return (
    <svg className="brand__mark" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" className="brand__track" />
      <circle cx="12" cy="12" r="9" className="brand__arc" pathLength="100" transform="rotate(-90 12 12)" />
      <circle cx="12" cy="3" r="2.4" className="brand__knob" transform="rotate(90 12 12)" />
    </svg>
  );
}

export default function App() {
  const [duration, setDuration] = useState(INITIAL_DURATION);
  const [timer] = useState(() => {
    const t = createTimer();
    t.load(durationToMs(INITIAL_DURATION));
    return t;
  });
  const clock = useSyncExternalStore(timer.subscribe, timer.getState);
  const { status } = clock;
  const isEditable = status === "idle" || status === "finished";

  const bellSoundRef = useRef(null);

  useEffect(() => {
    try {
      bellSoundRef.current = createBellSound();
    } catch (error) {
      console.warn("Audio context not available:", error);
    }
  }, []);

  const handleComplete = useEffectEvent(() => {
    try {
      bellSoundRef.current?.playBellSound();
    } catch (error) {
      console.warn("Could not play notification sound:", error);
    }
  });

  useEffect(() => {
    timer.setHandlers({ onComplete: () => handleComplete() });
    const onVisible = () => timer.sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [timer]);

  // Editing the duration previews it on the dial straight away.
  const changeDuration = (next) => {
    setDuration(next);
    timer.load(durationToMs(next));
  };

  const durationMs = durationToMs(duration);

  const toggle = () => {
    if (status === "running") timer.pause();
    else timer.start();
  };

  let sublabel = null;
  if (status === "running") sublabel = `Ends ${endTimeFormat.format(clock.endAt)}`;
  else if (status === "paused") sublabel = "Paused";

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
        <section className="stage" data-tone="focus" aria-label="Timer">
          <div className="enter enter--dial" style={{ "--i": 1 }}>
            <Dial
              status={status}
              durationMs={clock.durationMs}
              remainingMs={clock.remainingMs}
              endAt={clock.endAt}
              seconds={clock.seconds}
              label={status === "finished" ? "Time's up" : "Timer"}
              sublabel={sublabel}
            />
          </div>

          <div className="enter" style={{ "--i": 2 }}>
            <Controls
              status={status}
              canStart={durationMs > 0}
              onToggle={toggle}
              onReset={() => timer.reset()}
            />
          </div>

          <div className="enter" style={{ "--i": 3 }}>
            <DurationInput value={duration} onChange={changeDuration} disabled={!isEditable} />
          </div>
        </section>
      </main>
    </div>
  );
}
