// Ключи палитры становятся CSS-переменными с тем же именем, например var(--surface).
const light = {
  canvas: "#f5f7fb",
  surface: "#ffffff",
  inset: "#f4f6fd",
  text: "#161d32",
  secondary: "#5e6980",
  muted: "#68748a",
  line: "#e9ecf3",
  border: "#dce2ee",
  track: "#edf1fb",
  accent: "#345bea",
  "accent-soft": "#e8eeff",
  "accent-border": "#cddaff",
  primary: "#365ff5",
  "on-primary": "#ffffff",
  "brand-start": "#315cf4",
  "brand-end": "#527afe",
  "logo-light": "#7395ff",
  "on-brand": "#ffffff",
  income: "#087f57",
  "income-soft": "#e6f9f1",
  "income-chart": "#10b981",
  expense: "#bc3349",
  "expense-soft": "#ffedef",
  "expense-chart": "#ff696d",
  warning: "#805315",
  "warning-soft": "#fff6e6",
  backdrop: "#131b3855",
  shadow: "#23396806",
  "dialog-shadow": "#10205030",
  "category-subscription": "#0987aa",
  "category-debt": "#6862dd",
  "category-groceries": "#4169fa",
  "category-shopping": "#9470f7",
  "category-dining": "#ed982e",
  "category-transport": "#1bb39d",
  "category-entertainment": "#f47592",
  "category-housing": "#7491ad",
  "category-other": "#8999b0",
  "category-salary": "#15ae79",
  "category-transfer": "#478bf5",
  "category-income": "#16ad79",
};

type Theme = {
  label: string;
  scheme: "light" | "dark";
  colors: typeof light;
};

const dark: Theme["colors"] = {
  canvas: "#101421",
  surface: "#1a2030",
  inset: "#222b40",
  text: "#f0f3ff",
  secondary: "#c1cbe1",
  muted: "#a6b3cd",
  line: "#2b354b",
  border: "#404d67",
  track: "#323d55",
  accent: "#9bb6ff",
  "accent-soft": "#283959",
  "accent-border": "#506b9f",
  primary: "#4665db",
  "on-primary": "#ffffff",
  "brand-start": "#304ec7",
  "brand-end": "#526dec",
  "logo-light": "#698bff",
  "on-brand": "#ffffff",
  income: "#67dfb2",
  "income-soft": "#153a35",
  "income-chart": "#44dca9",
  expense: "#ff939f",
  "expense-soft": "#432837",
  "expense-chart": "#ff7f8e",
  warning: "#ffd694",
  "warning-soft": "#403322",
  backdrop: "#060a15ad",
  shadow: "#03071233",
  "dialog-shadow": "#03071280",
  "category-subscription": "#55c8e8",
  "category-debt": "#aaa1ff",
  "category-groceries": "#799dff",
  "category-shopping": "#b18dff",
  "category-dining": "#ffbc68",
  "category-transport": "#49d6be",
  "category-entertainment": "#ff8daa",
  "category-housing": "#90bfdd",
  "category-other": "#9eafc9",
  "category-salary": "#5adba9",
  "category-transfer": "#77b3ff",
  "category-income": "#47d39b",
};

const grayPink: Theme["colors"] = {
  ...dark,
  canvas: "#222225",
  surface: "#303034",
  inset: "#3b3a3f",
  text: "#fff9fb",
  secondary: "#d7cfd3",
  muted: "#beb5ba",
  line: "#47464c",
  border: "#69656c",
  track: "#504c52",
  accent: "#ffafcf",
  "accent-soft": "#553746",
  "accent-border": "#d48ca8",
  primary: "#f9a9c9",
  "on-primary": "#361c29",
  "brand-start": "#e894b7",
  "brand-end": "#ffd3e2",
  "logo-light": "#d6739c",
  "on-brand": "#361c29",
  income: "#83e4c2",
  "income-soft": "#24463e",
  "income-chart": "#65d8b0",
  expense: "#ffae97",
  "expense-soft": "#573731",
  "expense-chart": "#ff977f",
  warning: "#ffda94",
  "warning-soft": "#4c3f2e",
  backdrop: "#121014b8",
  shadow: "#120f131f",
  "dialog-shadow": "#110e1280",
  "category-groceries": "#ef98ba",
  "category-housing": "#b3aab9",
  "category-entertainment": "#ffab81",
};

const whitePink: Theme["colors"] = {
  ...light,
  canvas: "#fff7fa",
  surface: "#ffffff",
  inset: "#fff1f6",
  text: "#35212d",
  secondary: "#695362",
  muted: "#795f6f",
  line: "#f1e0e8",
  border: "#dfbfce",
  track: "#f7e4ed",
  accent: "#ac205e",
  "accent-soft": "#ffe3ef",
  "accent-border": "#c34c82",
  primary: "#b92266",
  "on-primary": "#ffffff",
  "brand-start": "#a51955",
  "brand-end": "#cc3777",
  "logo-light": "#f083b2",
  "on-brand": "#ffffff",
  income: "#006e50",
  "income-soft": "#e0f7ed",
  "income-chart": "#0c936f",
  expense: "#ae351e",
  "expense-soft": "#ffede6",
  "expense-chart": "#df5939",
  backdrop: "#38152566",
  shadow: "#8820490a",
  "dialog-shadow": "#69133333",
  "category-groceries": "#c73375",
  "category-housing": "#886c85",
  "category-entertainment": "#ed8252",
};

// Для новой темы добавьте запись с уникальным ключом и палитрой.
// Можно переопределить лишь часть цветов через colors: { ...light, accent: "..." }.
export const themes = {
  light: { label: "Светлая", scheme: "light", colors: light },
  dark: { label: "Тёмная", scheme: "dark", colors: dark },
  grayPink: { label: "Серо-розовая", scheme: "dark", colors: grayPink },
  whitePink: { label: "Бело-розовая", scheme: "light", colors: whitePink },
} satisfies Record<string, Theme>;

export type ThemeId = keyof typeof themes;
export type ThemeChoice = ThemeId | "system";
export const defaultTheme: ThemeChoice = "light";

export function themeChoice(value: string | null): ThemeChoice {
  return value === "system" || (value && Object.hasOwn(themes, value))
    ? (value as ThemeChoice)
    : defaultTheme;
}

export function resolveTheme(
  choice: ThemeChoice,
  prefersDark: boolean,
): ThemeId {
  if (choice === "system") return prefersDark ? "dark" : "light";
  return choice;
}
