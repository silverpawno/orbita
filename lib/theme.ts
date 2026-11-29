export const THEMES = ["light", "dark", "halloween", "winter"] as const;
export type Theme = typeof THEMES[number];
