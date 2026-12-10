import { useLayoutEffect, useRef, useState } from "react";
import { formatClock, formatSpoken } from "../lib/time";

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 136;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// Long timers move the arc a fraction of a pixel per frame. Skipping repaints
// smaller than this keeps weak devices nearly idle without visible stepping.
const MIN_STEP_PX = 0.25;
// How long the ring takes to wind up on load or sweep to a new phase.
const SWEEP_MS = 850;

const TICKS = Array.from({ length: 60 }, (_, i) => {
  const angle = (i / 60) * 2 * Math.PI;
  const major = i % 5 === 0;
  const inner = major ? 147 : 150;
  const outer = 155;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return {
    key: i,
    major,
    x1: CENTER + inner * sin,
    y1: CENTER - inner * cos,
    x2: CENTER + outer * sin,
    y2: CENTER - outer * cos,
  };
});

function Digit({ value }) {
  // Like an odometer: the old digit rolls out below as the new one drops in.
  // Keying each face by value remounts it, which replays its CSS animation,
  // so only digits that changed move.
  const [faces, setFaces] = useState({ current: value, previous: null });
  if (faces.current !== value) setFaces({ current: value, previous: faces.current });

  return (
    <span className="digit">
      {faces.previous !== null && (
        <span key={`out-${faces.previous}-${value}`} className="digit__face digit__face--out">
          {faces.previous}
        </span>
      )}
      <span key={value} className="digit__face">
        {value}
      </span>
    </span>
  );
}

const BURST_DOTS = Array.from({ length: 14 }, (_, i) => i);

// Dots fly off the ring and a ripple spreads when a round or task finishes.
// It is pure CSS and plays once per mount, so a new key replays it.
function Burst() {
  return (
    <span className="burst" aria-hidden="true">
      <span className="burst__ripple" />
      {BURST_DOTS.map((i) => (
        <span key={i} className="burst__ray" style={{ "--a": `${(i / BURST_DOTS.length) * 360}deg`, "--i": i }}>
          <span className="burst__dot" />
        </span>
      ))}
    </span>
  );
}

function Clock({ seconds }) {
  const text = formatClock(seconds);
  return (
    <span className={`clock ${text.length > 5 ? "clock--long" : ""}`} role="timer">
      <span className="sr-only">{formatSpoken(seconds)} left</span>
      <span className="clock__digits" aria-hidden="true">
        {text.split("").map((char, i) =>
          char === ":" ? (
            <span key={`sep-${text.length - i}`} className="clock__sep">
              :
            </span>
          ) : (
            // Keyed from the right so "1:00:00" → "59:59" keeps columns stable.
            <Digit key={`d-${text.length - i}`} value={char} />
          ),
        )}
      </span>
    </span>
  );
}

export default function Dial({
  status,
  durationMs,
  remainingMs,
  endAt,
  seconds,
  label,
  sublabel,
  tone = "focus",
  burst = 0,
  children,
}) {
  const arcRef = useRef(null);
  const knobRef = useRef(null);
  // The fraction of the ring last drawn. It starts empty so the ring winds up
  // on load.
  const shownRef = useRef(0);

  // The ring is painted straight onto the SVG from requestAnimationFrame, so it
  // moves smoothly without re-rendering React every frame. It is progress, not
  // decoration, so it keeps moving even under reduced motion; only the sweep
  // between phases is skipped there.
  useLayoutEffect(() => {
    const arc = arcRef.current;
    const knob = knobRef.current;
    let lastLength = -1;
    const running = status === "running" && endAt;
    const fractionOf = (leftMs) => (durationMs > 0 ? Math.min(1, Math.max(0, leftMs / durationMs)) : 0);
    const live = () => fractionOf(running ? endAt - Date.now() : remainingMs);

    const paint = (fraction) => {
      const length = fraction * CIRCUMFERENCE;
      if (lastLength >= 0 && Math.abs(length - lastLength) < MIN_STEP_PX) return;
      lastLength = length;
      shownRef.current = fraction;
      // The remaining arc runs from the moving edge clockwise back to 12
      // o'clock, so the edge sweeps forward like a clock hand.
      arc.setAttribute("stroke-dasharray", `${length} ${CIRCUMFERENCE}`);
      arc.setAttribute("stroke-dashoffset", `${length - CIRCUMFERENCE}`);
      arc.style.opacity = length > 0.5 ? "1" : "0";
      knob.setAttribute("transform", `rotate(${(1 - fraction) * 360} ${CENTER} ${CENTER})`);
    };

    // A reset or a new phase sweeps the ring from where it was drawn to where
    // it should be, easing into the live value if the timer is running.
    const from = shownRef.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sweep = !calm && Math.abs(live() - from) > 0.01;
    if (!sweep && !running) {
      paint(live());
      return undefined;
    }

    let frame = 0;
    const start = performance.now();
    const loop = (now) => {
      const t = sweep ? Math.min(1, (now - start) / SWEEP_MS) : 1;
      const target = live();
      paint(t < 1 ? from + (target - from) * (1 - (1 - t) ** 4) : target);
      if (t < 1 || running) frame = requestAnimationFrame(loop);
    };
    loop(start);
    return () => cancelAnimationFrame(frame);
  }, [status, durationMs, remainingMs, endAt]);

  return (
    <div className="dial" data-status={status} data-tone={tone}>
      <span className="dial__halo" aria-hidden="true" />
      <svg className="dial__svg" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <g className="dial__ticks">
          {TICKS.map((t) => (
            <line
              key={t.key}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              className={t.major ? "dial__tick dial__tick--major" : "dial__tick"}
            />
          ))}
        </g>
        <circle className="dial__track" cx={CENTER} cy={CENTER} r={RADIUS} />
        <circle
          ref={arcRef}
          className="dial__arc"
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          // Start the stroke at 12 o'clock. This is the only rotation; the old
          // ring rotated twice and started at 9 o'clock.
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
        />
        <g ref={knobRef}>
          <circle className="dial__knob" cx={CENTER} cy={CENTER - RADIUS} r="9" />
        </g>
      </svg>
      {burst > 0 && <Burst key={burst} />}
      <div className="dial__face">
        {label && <p className="dial__label">{label}</p>}
        <Clock seconds={seconds} />
        {sublabel && <p className="dial__sub">{sublabel}</p>}
        {children}
      </div>
    </div>
  );
}
