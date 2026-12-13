import { useEffect, useId, useRef, useState } from "react";
import { ALARM_SOUNDS } from "../bellSound";
import { SoundIcon } from "./Icons";

export default function SoundPicker({ value, onChange, onPreview, muted, onToggleMute }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const current = ALARM_SOUNDS.find((sound) => sound.id === value) ?? ALARM_SOUNDS[0];
  const label = muted ? "Sound settings, muted" : "Sound settings";

  useEffect(() => {
    if (!open) return undefined;
    rootRef.current.querySelector("select")?.focus();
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

  return (
    <div ref={rootRef} className="sound-picker">
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn"
        aria-expanded={open}
        aria-controls={`${id}-pop`}
        aria-label={label}
        title={label}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <SoundIcon muted={muted} />
      </button>
      {open && (
        <div id={`${id}-pop`} className="sound-pop">
          <p className="accent-pop__title">
            Alarm sound <span>{current.label}</span>
          </p>
          <div className="sound-pop__controls">
            <div className="sound-pop__select-wrap">
              <label className="sr-only" htmlFor={`${id}-select`}>Choose an alarm sound</label>
              <select
                id={`${id}-select`}
                className="field sound-pop__select"
                value={value}
                onChange={(event) => onChange(event.target.value)}
              >
                {ALARM_SOUNDS.map((sound) => (
                  <option key={sound.id} value={sound.id}>{sound.label}</option>
                ))}
              </select>
            </div>
            <button type="button" className="sound-pop__preview" onClick={onPreview}>
              Preview
            </button>
          </div>
          <button
            type="button"
            className="sound-pop__mute"
            aria-pressed={muted}
            onClick={onToggleMute}
          >
            {muted ? "Unmute sound" : "Mute sound"}
          </button>
        </div>
      )}
    </div>
  );
}
