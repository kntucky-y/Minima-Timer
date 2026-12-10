import { MODES } from "../lib/techniques";

// A segmented control built on native radios, so arrow keys work for free.
// The pill slides with a transform; it hides while a task timer is running.
// A dot marks modes holding a paused timer to come back to.
export default function ModeSwitch({ value, onChange, paused = [] }) {
  const index = MODES.findIndex((mode) => mode.id === value);
  return (
    <div
      className="modes"
      role="radiogroup"
      aria-label="Study technique"
      style={{ "--count": MODES.length, "--index": Math.max(0, index) }}
      data-empty={index < 0 || undefined}
    >
      <span className="modes__pill" aria-hidden="true" />
      {MODES.map((mode) => (
        <label key={mode.id} className="modes__option">
          <input
            type="radio"
            name="mode"
            className="sr-only"
            value={mode.id}
            checked={value === mode.id}
            onChange={() => onChange(mode.id)}
          />
          <span className="modes__name">
            {mode.name}
            {paused.includes(mode.id) && value !== mode.id && (
              <>
                <span className="modes__dot" aria-hidden="true" />
                <span className="sr-only">, paused</span>
              </>
            )}
          </span>
        </label>
      ))}
    </div>
  );
}
