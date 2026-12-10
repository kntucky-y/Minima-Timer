// Study techniques and how one phase leads to the next.
export const TECHNIQUES = {
  pomodoro: {
    name: "Pomodoro",
    focus: 25,
    short: 5,
    long: 15,
    longEvery: 4,
    blurb: "25 min of focus, then a 5 min break. Every fourth break is 15 min.",
  },
  "52-17": {
    name: "52/17",
    focus: 52,
    short: 17,
    blurb: "52 min of deep work, then 17 min fully away from the screen.",
  },
  "90-20": {
    name: "90/20",
    focus: 90,
    short: 20,
    blurb: "One 90 min ultradian cycle of focus, then 20 min to recover.",
  },
};

export const MODES = [
  { id: "pomodoro", name: "Pomodoro" },
  { id: "52-17", name: "52/17" },
  { id: "90-20", name: "90/20" },
  { id: "custom", name: "Custom" },
];

export const CUSTOM_BLURB = "Set any duration. Handy for exams, readings and quick sprints.";

export function phaseName(technique, kind) {
  if (kind === "focus") return "Focus";
  if (kind === "long") return "Long break";
  return technique.long ? "Short break" : "Break";
}

export function nextPhase(technique, session) {
  if (session.kind !== "focus") return { ...session, kind: "focus" };
  const completed = session.completed + 1;
  const long = technique.longEvery && completed % technique.longEvery === 0;
  return { ...session, kind: long ? "long" : "short", completed };
}

export function freshSession(mode) {
  return { mode, kind: mode === "custom" ? "custom" : "focus", completed: 0 };
}
