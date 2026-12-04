import { useEffect, useState } from "react";

const KEY = "hms_theme";
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const systemDark = () => window.matchMedia?.("(prefers-color-scheme: dark)").matches;

export const applyTheme = (t) => {
  document.documentElement.dataset.theme = t === "dark" || (!t && systemDark()) ? "dark" : "light";
};
applyTheme(read()); // run once at startup, before React paints

export function useTheme() {
  const [theme, setTheme] = useState(() => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"));
  useEffect(() => {
    applyTheme(theme);
    try { localStorage.setItem(KEY, theme); } catch { /* private mode */ }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === "dark" ? "light" : "dark"))];
}
