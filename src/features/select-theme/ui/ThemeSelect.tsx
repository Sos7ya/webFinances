import { Palette } from "lucide-react";
import { themes } from "@/shared/config/themes";
import { useTheme } from "../model/useTheme";
import styles from "./ThemeSelect.module.css";

export function ThemeSelect() {
  const { choice, selectTheme } = useTheme();
  const label = choice === "system" ? "Как в системе" : themes[choice].label;
  return (
    <label className={styles.picker} title={`Тема оформления · ${label}`}>
      <Palette aria-hidden="true" />
      <select
        aria-label="Тема оформления"
        value={choice}
        onChange={(event) => selectTheme(event.target.value)}
      >
        {Object.entries(themes).map(([id, theme]) => (
          <option key={id} value={id}>
            {theme.label}
          </option>
        ))}
        <option value="system">Как в системе</option>
      </select>
    </label>
  );
}
