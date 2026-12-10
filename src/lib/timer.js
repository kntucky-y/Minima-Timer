// A wall-clock countdown that lives outside React. Remaining time is always
// derived from `endAt`, so a throttled tab or a slow device never makes the
// clock drift; React only hears about it once per whole second.

const secondsOf = (ms) => Math.ceil(ms / 1000);

export function createTimer() {
  let state = {
    status: "idle", // idle | running | paused | finished
    durationMs: 0,
    // While running this holds the time left when the current run started.
    remainingMs: 0,
    endAt: null,
    seconds: 0,
  };
  let handlers = {};
  let tickId = null;
  let doneId = null;
  const listeners = new Set();

  function emit(next) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function clearTimers() {
    clearTimeout(tickId);
    clearTimeout(doneId);
    tickId = null;
    doneId = null;
  }

  // Report how long the run that just ended actually lasted, so the app can
  // credit focus time even when a phase is paused, skipped or switched away.
  function endRun(leftMs) {
    const spent = state.remainingMs - leftMs;
    if (spent > 0) handlers.onRun?.(spent);
  }

  function scheduleTick() {
    const left = state.endAt - Date.now();
    if (left <= 0) return;
    // Wake just after the next whole second so the digits flip on time.
    tickId = setTimeout(() => {
      const seconds = secondsOf(Math.max(0, state.endAt - Date.now()));
      if (seconds !== state.seconds) emit({ ...state, seconds });
      scheduleTick();
    }, (left % 1000) + 15);
  }

  function finish() {
    // How long after its end the run is noticed: large when the page was
    // closed or the device slept through it.
    const lateMs = Math.max(0, Date.now() - state.endAt);
    clearTimers();
    endRun(0);
    emit({ ...state, status: "finished", remainingMs: 0, endAt: null, seconds: 0 });
    handlers.onComplete?.({ lateMs });
  }

  function stopRun() {
    if (state.status !== "running") return state.remainingMs;
    clearTimers();
    const left = Math.max(0, state.endAt - Date.now());
    endRun(left);
    return left;
  }

  function start() {
    if (state.status === "running") return;
    const remaining = state.status === "finished" ? state.durationMs : state.remainingMs;
    if (remaining <= 0) return;
    emit({
      ...state,
      status: "running",
      endAt: Date.now() + remaining,
      remainingMs: remaining,
      seconds: secondsOf(remaining),
    });
    scheduleTick();
    // A single one-shot timeout, not the tick chain, ends the run. Browsers
    // throttle chained timers in background tabs but let this one fire on time.
    doneId = setTimeout(finish, remaining);
  }

  function load(durationMs, { autoStart = false } = {}) {
    stopRun();
    const ms = Math.max(0, Math.round(durationMs));
    emit({ status: "idle", durationMs: ms, remainingMs: ms, endAt: null, seconds: secondsOf(ms) });
    if (autoStart) start();
  }

  // Pick up a timer saved before the page closed. A run that ended meanwhile
  // stays "running" until `sync` finishes it, which has to wait until the
  // handlers are set so its time and completion are still reported.
  function restore({ status, durationMs, remainingMs, endAt }) {
    clearTimers();
    if (status === "running") {
      const left = endAt - Date.now();
      emit({ status, durationMs, remainingMs, endAt, seconds: secondsOf(Math.max(0, left)) });
      if (left > 0) {
        scheduleTick();
        doneId = setTimeout(finish, left);
      }
    } else if (status === "paused" || status === "finished") {
      emit({ status, durationMs, remainingMs, endAt: null, seconds: secondsOf(remainingMs) });
    } else {
      load(durationMs);
    }
  }

  function pause() {
    if (state.status !== "running") return;
    const left = stopRun();
    emit({ ...state, status: "paused", endAt: null, remainingMs: left, seconds: secondsOf(left) });
  }

  function reset() {
    stopRun();
    emit({
      ...state,
      status: "idle",
      endAt: null,
      remainingMs: state.durationMs,
      seconds: secondsOf(state.durationMs),
    });
  }

  // Timeouts can land late after the device sleeps; catch up when the page is
  // visible again.
  function sync() {
    if (state.status !== "running") return;
    const left = state.endAt - Date.now();
    if (left <= 0) finish();
    else if (secondsOf(left) !== state.seconds) emit({ ...state, seconds: secondsOf(left) });
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setHandlers(next) {
      handlers = next;
    },
    load,
    restore,
    start,
    pause,
    reset,
    sync,
  };
}
