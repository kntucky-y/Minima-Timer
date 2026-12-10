import { useLayoutEffect, useRef } from "react";

const DURATION = 900;

// Counts from zero the first time the number scrolls into view, then simply
// shows new values. Text is written through a ref so counting never
// re-renders React. `format` must be a stable function.
export default function CountUp({ value, format }) {
  const ref = useRef(null);
  const revealed = useRef(false);

  useLayoutEffect(() => {
    const el = ref.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (revealed.current || calm || value === 0) {
      el.textContent = format(value);
      revealed.current = revealed.current || value !== 0 || calm;
      return undefined;
    }

    el.textContent = format(0);
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - start) / DURATION);
          const eased = 1 - (1 - t) ** 3;
          el.textContent = format(Math.round(value * eased));
          if (t < 1) frame = requestAnimationFrame(step);
          else revealed.current = true;
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, format]);

  return <span ref={ref} />;
}
