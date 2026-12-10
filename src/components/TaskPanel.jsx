import { useId, useState } from "react";
import { usePersistentState } from "../lib/storage";
import { formatClock } from "../lib/time";
import { CheckIcon, PauseIcon, PlayIcon, PlusIcon, TrashIcon } from "./Icons";

const MAX_TITLE = 120;

const sanitizeDraft = (raw, fallback) => (typeof raw === "string" ? raw.slice(0, MAX_TITLE) : fallback);
const sanitizeMinutes = (raw, fallback) => (typeof raw === "string" && /^\d{0,3}$/.test(raw) ? raw : fallback);

function clampMinutes(raw) {
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1) return 25;
  return Math.min(600, n);
}

// The active row's progress bar is a CSS animation keyed to each run, so it
// drains on the compositor with no JavaScript per frame.
function RowProgress({ clock }) {
  const { status, durationMs, remainingMs, endAt } = clock;
  const from = durationMs > 0 ? remainingMs / durationMs : 0;
  return (
    <span className="task__progress" aria-hidden="true">
      <ProgressBar
        key={status === "running" ? endAt : "still"}
        running={status === "running"}
        from={from}
        remainingMs={remainingMs}
        seconds={clock.seconds}
      />
    </span>
  );
}

function ProgressBar({ running, from, remainingMs, seconds }) {
  // A run restored after a reload began before this bar mounted; start the
  // animation part way through so it lines up with the dial.
  const [elapsedMs] = useState(() => Math.max(0, remainingMs - seconds * 1000));
  return (
    <span
      className="task__progress-bar"
      data-running={running || undefined}
      style={{ "--from": from, animationDuration: `${remainingMs}ms`, animationDelay: `${-elapsedMs}ms` }}
    />
  );
}

function TaskRow({ task, index, active, clock, parked, onStart, onToggleDone, onDelete }) {
  const running = active && clock.status === "running";
  // A task switched away from keeps its time; show it as the row's state.
  const shown = active ? clock : parked;
  let meta = `${task.minutes} min`;
  if (shown?.status === "finished") meta = "Time's up";
  else if (shown?.status === "paused" || active) {
    meta = `${formatClock(shown.seconds)} left${shown.status === "paused" ? " · paused" : ""}`;
  }

  return (
    <li
      className="task"
      data-active={active || undefined}
      data-parked={(!active && parked?.status === "paused") || undefined}
      data-done={task.done || undefined}
      style={{ "--i": index }}
    >
      <button
        type="button"
        className="task__check"
        role="checkbox"
        aria-checked={task.done}
        aria-label={`Mark “${task.title}” as ${task.done ? "not done" : "done"}`}
        onClick={() => onToggleDone(task)}
      >
        <CheckIcon size={14} />
      </button>
      <div className="task__body">
        <span className="task__title">{task.title}</span>
        <span className="task__meta">{meta}</span>
      </div>
      {!task.done && (
        <button
          type="button"
          className="task__btn task__btn--play"
          onClick={() => onStart(task)}
          aria-label={
            running
              ? `Pause “${task.title}”`
              : shown?.status === "paused"
                ? `Resume “${task.title}”`
                : `Start timer for “${task.title}”`
          }
          title={running ? "Pause" : shown?.status === "paused" ? "Resume" : "Start timer"}
        >
          {running ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
        </button>
      )}
      <button
        type="button"
        className="task__btn task__btn--delete"
        onClick={() => onDelete(task)}
        aria-label={`Delete “${task.title}”`}
        title="Delete"
      >
        <TrashIcon size={16} />
      </button>
      {(active || parked?.status === "paused") && <RowProgress clock={shown} />}
    </li>
  );
}

export default function TaskPanel({
  tasks,
  activeId,
  clock,
  parked = {},
  onAdd,
  onStart,
  onToggleDone,
  onDelete,
  onClearDone,
}) {
  // A half-typed task and the last time limit used both survive a reload,
  // so a run of similar tasks only needs the title each time.
  const [title, setTitle] = usePersistentState("minima:task-draft", "", sanitizeDraft);
  const [minutes, setMinutes] = usePersistentState("minima:task-minutes", "25", sanitizeMinutes);
  const id = useId();
  const left = tasks.filter((t) => !t.done).length;
  const hasDone = tasks.some((t) => t.done);

  const submit = (event) => {
    event.preventDefault();
    const clean = title.trim().slice(0, MAX_TITLE);
    if (!clean) return;
    onAdd({ title: clean, minutes: clampMinutes(minutes) });
    setTitle("");
  };

  return (
    <section className="card tasks" aria-labelledby={`${id}-heading`}>
      <header className="card__head">
        <h2 id={`${id}-heading`} className="card__title">
          Tasks
        </h2>
        {tasks.length > 0 && <span className="card__meta">{left === 0 ? "All done" : `${left} left`}</span>}
      </header>

      <form className="task-form" onSubmit={submit}>
        <label htmlFor={`${id}-title`} className="sr-only">
          Task
        </label>
        <input
          id={`${id}-title`}
          className="field task-form__title"
          placeholder="Add a task"
          value={title}
          maxLength={MAX_TITLE}
          autoComplete="off"
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="task-form__minutes">
          <label htmlFor={`${id}-minutes`} className="sr-only">
            Time limit in minutes
          </label>
          <input
            id={`${id}-minutes`}
            className="field"
            type="text"
            inputMode="numeric"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))}
            onFocus={(e) => e.target.select()}
          />
          <span aria-hidden="true">min</span>
        </div>
        <button type="submit" className="task-form__add" disabled={!title.trim()} aria-label="Add task" title="Add task">
          <PlusIcon />
        </button>
      </form>

      {tasks.length === 0 ? (
        <div className="tasks__empty">
          <p>No tasks yet.</p>
          <p>Add what you're working on and give it a time limit. Press play to start its timer.</p>
        </div>
      ) : (
        <ul className="tasks__list">
          {tasks.map((task, index) => (
            <TaskRow
              key={task.id}
              task={task}
              index={index}
              active={task.id === activeId}
              clock={clock}
              parked={parked[task.id]}
              onStart={onStart}
              onToggleDone={onToggleDone}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}

      {hasDone && (
        <button type="button" className="link-btn" onClick={onClearDone}>
          Clear finished
        </button>
      )}
    </section>
  );
}
