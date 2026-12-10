// Today's totals, plus focus time for past days. Today's numbers reset on the
// first change after local midnight; the day that ended moves into history.

const HISTORY_DAYS = 60;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
// A day counts toward the streak once it has a minute of focus.
const STREAK_MIN_MS = 60000;

const pad = (n) => String(n).padStart(2, "0");
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function todayKey() {
  return keyOf(new Date());
}

// The date `offset` days from a YYYY-MM-DD key, in local time.
function shiftDay(key, offset) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d + offset);
}

const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

function sanitizeHistory(raw, today) {
  const oldest = keyOf(shiftDay(today, -HISTORY_DAYS));
  const history = {};
  if (raw && typeof raw === "object") {
    for (const [day, ms] of Object.entries(raw)) {
      if (DAY_RE.test(day) && day >= oldest && day < today && count(ms) > 0) history[day] = count(ms);
    }
  }
  return history;
}

// Move a finished day's focus time into history and start today at zero.
function rollOver(stats) {
  const today = todayKey();
  if (stats.day === today) return stats;
  const history = { ...stats.history };
  if (stats.focusMs > 0) history[stats.day] = stats.focusMs;
  return { day: today, focusMs: 0, rounds: 0, tasksDone: 0, history: sanitizeHistory(history, today) };
}

export function emptyStats() {
  return { day: todayKey(), focusMs: 0, rounds: 0, tasksDone: 0, history: {} };
}

export function sanitizeStats(raw) {
  if (!raw || typeof raw !== "object") return emptyStats();
  const day = typeof raw.day === "string" && DAY_RE.test(raw.day) ? raw.day : todayKey();
  return rollOver({
    day,
    focusMs: count(raw.focusMs),
    rounds: count(raw.rounds),
    tasksDone: count(raw.tasksDone),
    history: sanitizeHistory(raw.history, day),
  });
}

export function addStats(prev, { focusMs = 0, rounds = 0, tasksDone = 0 }) {
  const base = rollOver(prev);
  return {
    ...base,
    focusMs: base.focusMs + focusMs,
    rounds: base.rounds + rounds,
    tasksDone: Math.max(0, base.tasksDone + tasksDone),
  };
}

// The seven days ending on the stats' day, oldest first. `todayMs` is passed
// in so a run in progress shows up on today's bar.
export function lastWeek(stats, todayMs) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = shiftDay(stats.day, i - 6);
    const key = keyOf(date);
    return { key, date, focusMs: i === 6 ? todayMs : (stats.history[key] ?? 0) };
  });
}

// Days in a row with some focus, ending today. A quiet today doesn't break
// the streak yet; the day isn't over.
export function streakOf(stats, todayMs) {
  let streak = todayMs >= STREAK_MIN_MS ? 1 : 0;
  for (let i = 1; i <= HISTORY_DAYS; i++) {
    if ((stats.history[keyOf(shiftDay(stats.day, -i))] ?? 0) < STREAK_MIN_MS) break;
    streak++;
  }
  return streak;
}
