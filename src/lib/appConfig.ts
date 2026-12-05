export const themes = {
  "paper-light": "Paper Light",
  "terminal-dark": "Terminal Dark",
  "tactile-pop": "Tactile Pop",
  "editorial-warm": "Editorial Warm",
  "midnight-indigo": "Midnight Indigo",
} as const;

export type Theme = keyof typeof themes;

export const APP_CONFIG = {
  APP_ID: "31",
  APP_SLUG: "vramcalc",
  APP_NAME: "Local LLM VRAM Calculator",
  APP_SHORT_NAME: "VRAM Calc",
  APP_TAGLINE: "Estimate model weights, KV-cache memory, and hardware fit before loading an LLM on your own GPU.",
  CATEGORY: "ai",
  DEFAULT_THEME: "terminal-dark" as Theme,
};
