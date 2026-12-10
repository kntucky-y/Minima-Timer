import { PauseIcon, PlayIcon, ResetIcon } from "./Icons";

const LABELS = { running: "Pause", paused: "Resume", finished: "Restart", idle: "Start" };

export default function Controls({ status, canStart, onToggle, onReset, extra }) {
  const running = status === "running";
  return (
    <div className="controls">
      <div className="controls__side controls__side--start">
        <button
          type="button"
          className="icon-btn icon-btn--lg"
          onClick={onReset}
          disabled={status === "idle"}
          aria-label="Reset timer"
          title="Reset"
        >
          <ResetIcon />
        </button>
      </div>
      <button type="button" className="btn-primary" onClick={onToggle} disabled={!canStart && !running}>
        <span key={running ? "pause" : "play"} className="btn-primary__icon">
          {running ? <PauseIcon /> : <PlayIcon />}
        </span>
        {LABELS[status]}
      </button>
      <div className="controls__side">{extra}</div>
    </div>
  );
}
