import { useId } from "react";
import CountUp from "./CountUp";

const formatFocus = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
};
const formatCount = (n) => String(n);

export default function TodayCard({ focusMs, rounds, tasksDone }) {
  const id = useId();
  return (
    <section className="card today" aria-labelledby={id}>
      <header className="card__head">
        <h2 id={id} className="card__title">
          Today
        </h2>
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
    </section>
  );
}
