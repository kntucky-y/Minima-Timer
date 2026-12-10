import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { createBellSound } from "./bellSound";
import { createTimer } from "./lib/timer";
import Dial from "./components/Dial";
import "./App.css";

function TimeInput({ label, value, onChange, disabled, placeholder = "00" }) {
  return (
    <div className="time-input">
      <input
        type="number"
        min="0"
        max={label === "Hours" ? "23" : "59"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        className="time-field"
      />
      <label className="time-label">{label}</label>
    </div>
  );
}

function ActionButton({ children, onClick, disabled, variant = "primary" }) {
  return (
    <button className={`action-button ${variant}`} onClick={onClick} disabled={disabled}>
      <span className="button-content">{children}</span>
    </button>
  );
}

const toMs = (h, m, s) =>
  (Math.max(0, parseInt(h || "0", 10) || 0) * 3600 +
    Math.max(0, parseInt(m || "0", 10) || 0) * 60 +
    Math.max(0, parseInt(s || "0", 10) || 0)) *
  1000;

export default function App() {
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("");
  const [theme, setTheme] = useState("dark");

  const [timer] = useState(createTimer);
  const clock = useSyncExternalStore(timer.subscribe, timer.getState);
  const isRunning = clock.status === "running";
  const isPaused = clock.status === "paused";
  const isEditable = clock.status === "idle" || clock.status === "finished";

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

  // Editing the inputs previews the new duration on the dial straight away.
  const updateInput = (setter, h, m, s) => (value) => {
    setter(value);
    if (isEditable) timer.load(toMs(h(value), m(value), s(value)));
  };
  const onHours = updateInput(setHours, (v) => v, () => minutes, () => seconds);
  const onMinutes = updateInput(setMinutes, () => hours, (v) => v, () => seconds);
  const onSeconds = updateInput(setSeconds, () => hours, () => minutes, (v) => v);

  const inputMs = toMs(hours, minutes, seconds);

  const handleStart = () => {
    if (isRunning) return timer.pause();
    if (isPaused) return timer.start();
    if (inputMs <= 0) return;
    timer.load(inputMs, { autoStart: true });
  };

  const getButtonText = () => {
    if (isRunning) return "Pause";
    if (isPaused) return "Resume";
    return "Start";
  };

  return (
    <div className={`app theme-${theme}`}>
      <div className="timer-container">
        <div className="theme-controls">
          <button
            className={`theme-btn ${theme === "dark" ? "active" : ""}`}
            onClick={() => setTheme("dark")}
          >
            Dark
          </button>
          <button
            className={`theme-btn ${theme === "light" ? "active" : ""}`}
            onClick={() => setTheme("light")}
          >
            Light
          </button>
        </div>

        <div className="time-inputs">
          <TimeInput label="HOURS" value={hours} onChange={onHours} disabled={!isEditable} />
          <TimeInput label="MINUTES" value={minutes} onChange={onMinutes} disabled={!isEditable} />
          <TimeInput label="SECONDS" value={seconds} onChange={onSeconds} disabled={!isEditable} />
        </div>

        <Dial
          status={clock.status}
          durationMs={clock.durationMs}
          remainingMs={clock.remainingMs}
          endAt={clock.endAt}
          seconds={clock.seconds}
          label={clock.status === "finished" ? "Done" : null}
        />

        <div className="timer-controls">
          <ActionButton onClick={handleStart} disabled={inputMs <= 0 && !isPaused && !isRunning}>
            {getButtonText()}
          </ActionButton>
          <ActionButton
            onClick={() => timer.load(inputMs)}
            disabled={clock.status === "idle"}
            variant="secondary"
          >
            Reset
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
