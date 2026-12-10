import { useEffect, useState } from "react";

export function loadJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked (private windows). Keep working in memory.
  }
}

// State that survives reloads. `sanitize` repairs whatever was stored, since
// it may come from an older version of the app or be edited by hand.
export function usePersistentState(key, fallback, sanitize) {
  const [value, setValue] = useState(() => {
    const initial = typeof fallback === "function" ? fallback() : fallback;
    const stored = loadJSON(key);
    return stored == null ? initial : sanitize(stored, initial);
  });

  useEffect(() => {
    saveJSON(key, value);
  }, [key, value]);

  return [value, setValue];
}
