import { useState } from "react";

const PREFIX = "minima:";

function clearSavedData() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage may be blocked; there is nothing saved to clear then.
  }
  window.location.reload();
}

// Says where the data lives, with a way to wipe it. Clearing asks once
// first, since tasks and history can't come back.
export default function DataNote() {
  const [confirming, setConfirming] = useState(false);

  return (
    <footer className="data-note">
      {confirming ? (
        <p className="data-note__text" role="alert">
          Delete your tasks, stats and settings from this browser?
          <span className="data-note__actions">
            <button type="button" className="data-note__danger" onClick={clearSavedData}>
              Yes, clear it
            </button>
            <button type="button" className="link-btn" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </span>
        </p>
      ) : (
        <p className="data-note__text">
          Your tasks, stats and settings are saved in this browser only. Nothing is sent anywhere.
          <button type="button" className="link-btn" onClick={() => setConfirming(true)}>
            Clear saved data
          </button>
        </p>
      )}
    </footer>
  );
}
