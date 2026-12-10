import { useId } from "react";
import CountUp from "./CountUp";

const formatFocus = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
};
const formatCount = (n) => String(n);
const weekday = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
const weekdayLong = new Intl.DateTimeFormat(undefined, { weekday: "long" });
// Short days still read as short on the chart, even in a quiet week.
const MIN_SCALE_MS = 30 * 60000;

function WeekChart({ week }) {
  const max = Math.max(MIN_SCALE_MS, ...week.map((d) => d.focusMs));
  const describe = (d) => `${weekdayLong.format(d.date)} ${formatFocus(Math.floor(d.focusMs / 60000))}`;
  const summary = week.map(describe).join(", ");

  return (
    <div className="week" role="img" aria-label={`Focus over the last 7 days: ${summary}`}>
      {week.map((d, i) => (
        <div key={d.key} className="week__day" data-today={i === week.length - 1 || undefined} title={describe(d)}>
          <span className="week__track">
            <span
              className="week__bar"
              data-empty={d.focusMs === 0 || undefined}
              style={{ "--h": d.focusMs > 0 ? Math.max(0.06, d.focusMs / max) : 0, "--i": i }}
            />
          </span>
          <span className="week__label" aria-hidden="true">
            {weekday.format(d.date)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function TodayCard({ focusMs, rounds, tasksDone, week, streak }) {
  const id = useId();
  return (
    <section className="card today" aria-labelledby={id}>
      <header className="card__head">
        <h2 id={id} className="card__title">
          Today
        </h2>
        {streak > 1 && <span className="card__meta">{streak}-day streak</span>}
      </header>
      <dl className="today__stats">
        <div className="today__hero">
          <dt>Focused</dt>
          <dd>
            <CountUp value={Math.floor(focusMs / 60000)} format={formatFocus} />
          </dd>
        </div>
        <div className="today__small">
          <dt>Rounds</dt>
          <dd>
            <CountUp value={rounds} format={formatCount} />
          </dd>
        </div>
        <div className="today__small">
          <dt>Tasks done</dt>
          <dd>
            <CountUp value={tasksDone} format={formatCount} />
          </dd>
        </div>
      </dl>
      <WeekChart week={week} />
    </section>
  );
}
