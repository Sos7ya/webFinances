import { useLayoutEffect, useState } from "react";
import {
  defaultTheme,
  resolveTheme,
  themeChoice,
  themes,
  type ThemeChoice,
} from "@/shared/config/themes";

const key = "webfinance.theme";

function readTheme() {
  try {
    return themeChoice(localStorage.getItem(key));
  } catch {
    return defaultTheme;
  }
}

export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>(readTheme);

  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function apply() {
      const id = resolveTheme(choice, media.matches);
      const root = document.documentElement;
      const theme = themes[id];
      root.dataset.theme = id;
      root.style.colorScheme = theme.scheme;
      for (const [name, value] of Object.entries(theme.colors)) {
        root.style.setProperty("--" + name, value);
      }
    }
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) setChoice(readTheme());
    }
    apply();
    if (choice === "system") media.addEventListener("change", apply);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", apply);
      window.removeEventListener("storage", sync);
    };
  }, [choice]);

  function selectTheme(value: string) {
    const next = themeChoice(value);
    setChoice(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      // При отключённом хранилище выбор действует в текущей вкладке.
    }
  }
  return { choice, selectTheme };
}
