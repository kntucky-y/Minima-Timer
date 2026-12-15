import { useEffect, useEffectEvent, useRef } from "react";

export default function AlarmDialog({ message, onStop }) {
  const stopRef = useRef(null);
  const stop = useEffectEvent(() => onStop());

  useEffect(() => {
    stopRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") stop();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!message) return null;

  return (
    <div className="alarm-backdrop">
      <section
        className="alarm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="alarm-title"
        aria-describedby="alarm-message"
      >
        <div className="alarm-dialog__mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p className="alarm-dialog__eyebrow">Minima Timer</p>
        <h2 id="alarm-title">Time is up</h2>
        <p id="alarm-message" className="alarm-dialog__message">{message}</p>
        <button ref={stopRef} type="button" className="alarm-dialog__stop" onClick={stop}>
          Stop alarm
        </button>
      </section>
    </div>
  );
}
