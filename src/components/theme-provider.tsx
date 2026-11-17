"use client";

import { useEffect, type ReactNode } from "react";

const themeStorageKey = "biblioteca-theme";

type Theme = "dark" | "light";

function getPreferredTheme(): Theme {
  const storedTheme = window.localStorage.getItem(themeStorageKey);

  if (storedTheme === "dark" || storedTheme === "light") {
    return storedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  window.localStorage.setItem(themeStorageKey, theme);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    setTheme(getPreferredTheme());
  }, []);

  return children;
}
