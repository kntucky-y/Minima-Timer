// Today's totals. They reset on the first change after local midnight.

function todayKey() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

export function emptyStats() {
  return { day: todayKey(), focusMs: 0, rounds: 0, tasksDone: 0 };
}

export function sanitizeStats(raw) {
  const fresh = emptyStats();
  if (!raw || raw.day !== fresh.day) return fresh;
  return { day: fresh.day, focusMs: count(raw.focusMs), rounds: count(raw.rounds), tasksDone: count(raw.tasksDone) };
}

export function addStats(prev, { focusMs = 0, rounds = 0, tasksDone = 0 }) {
  const base = prev.day === todayKey() ? prev : emptyStats();
  return {
    ...base,
    focusMs: base.focusMs + focusMs,
    rounds: base.rounds + rounds,
    tasksDone: Math.max(0, base.tasksDone + tasksDone),
  };
}
