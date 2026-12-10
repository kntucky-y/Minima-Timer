import { useEffect, useId, useRef, useState } from "react";
import { ACCENTS } from "../lib/accents";

// A header button showing the current timer color, which opens a row of
// swatches. Native radios inside give arrow-key selection for free.
export default function AccentPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const current = ACCENTS.find((a) => a.id === value) ?? ACCENTS[0];

  useEffect(() => {
    if (!open) return undefined;
    rootRef.current.querySelector("input:checked")?.focus();
    const onPointer = (event) => {
      if (!rootRef.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = `Timer color: ${current.name}`;
  return (
    <div ref={rootRef} className="accent-picker">
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn"
        aria-expanded={open}
        aria-controls={`${id}-pop`}
        aria-label={label}
        title={label}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="accent-picker__dot" aria-hidden="true" />
      </button>
      {open && (
        <div id={`${id}-pop`} className="accent-pop">
          <p id={`${id}-title`} className="accent-pop__title">
            Timer color <span>{current.name}</span>
          </p>
          <div className="accent-pop__swatches" role="radiogroup" aria-labelledby={`${id}-title`}>
            {ACCENTS.map((accent, i) => (
              <label key={accent.id} className="swatch" data-accent={accent.id} title={accent.name} style={{ "--i": i }}>
                <input
                  type="radio"
                  className="sr-only"
                  name={`${id}-accent`}
                  value={accent.id}
                  checked={accent.id === current.id}
                  onChange={() => onChange(accent.id)}
                />
                <span className="swatch__dot" aria-hidden="true" />
                <span className="sr-only">{accent.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
