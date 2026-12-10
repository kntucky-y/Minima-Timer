import { durationToMs } from "../lib/time";

const PRESETS = [5, 10, 15, 25, 45, 60];
const FIELDS = [
  { key: "h", label: "Hours", max: 23 },
  { key: "m", label: "Minutes", max: 59 },
  { key: "s", label: "Seconds", max: 59 },
];

// Digits only, at most two of them, never above the field's max.
function clean(raw, max) {
  const digits = raw.replace(/\D/g, "").slice(-2);
  if (digits === "") return "";
  return String(Math.min(max, parseInt(digits, 10)));
}

export default function DurationInput({ value, onChange, disabled }) {
  const totalMinutes = durationToMs(value) / 60000;

  return (
    <div className="duration">
      <div className="duration__fields" role="group" aria-label="Custom duration">
        {FIELDS.map(({ key, label, max }, i) => (
          <div key={key} className="duration__group">
            {i > 0 && (
              <span className="duration__sep" aria-hidden="true">
                :
              </span>
            )}
            <div className="duration__field">
              <input
                id={`duration-${key}`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="00"
                value={value[key]}
                onChange={(e) => onChange({ ...value, [key]: clean(e.target.value, max) })}
                onFocus={(e) => e.target.select()}
                disabled={disabled}
              />
              <label htmlFor={`duration-${key}`}>{label}</label>
            </div>
          </div>
        ))}
      </div>
      <div className="chips" role="group" aria-label="Quick durations">
        {PRESETS.map((minutes) => (
          <button
            key={minutes}
            type="button"
            className="chip"
            aria-pressed={totalMinutes === minutes}
            disabled={disabled}
            onClick={() =>
              onChange({ h: minutes >= 60 ? String(minutes / 60) : "", m: minutes >= 60 ? "" : String(minutes), s: "" })
            }
          >
            {minutes >= 60 ? `${minutes / 60} hr` : `${minutes} min`}
          </button>
        ))}
      </div>
    </div>
  );
}
