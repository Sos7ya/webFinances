import { storageKeys } from "../../shared/config/storage.ts";
export type Profile = {
  name: string;
  /** Баланс на момент начала учёта в копейках. */
  openingBalance: number;
};

const key = storageKeys.profile;

export function loadProfile(): Profile | null {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : null;
}

export function saveProfile(profile: Profile) {
  localStorage.setItem(key, JSON.stringify(profile));
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toLocaleUpperCase("ru");
}
