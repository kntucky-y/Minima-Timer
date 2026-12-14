// Timer colors. Their values live in index.css as [data-accent] rules.
export const ACCENTS = [
  { id: "sage", name: "Sage" },
  { id: "mist", name: "Mist" },
  { id: "lilac", name: "Lilac" },
  { id: "rose", name: "Rose" },
  { id: "moss", name: "Moss" },
  { id: "graphite", name: "Graphite" },
  { id: "peach", name: "Peach" },
  { id: "butter", name: "Butter" },
  { id: "periwinkle", name: "Periwinkle" },
  { id: "mint", name: "Mint" },
];

export const DEFAULT_ACCENT = "sage";

export function applyAccent(id) {
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (root.dataset.accent === id) return;
  // Cross-fade a change the visitor made; the first color just appears.
  if (root.dataset.accent && document.startViewTransition && !calm) {
    // A quick second change skips the first fade, which rejects `ready`;
    // the color still applies, so that's not an error.
    document.startViewTransition(() => (root.dataset.accent = id)).ready.catch(() => {});
  } else {
    root.dataset.accent = id;
  }
}
