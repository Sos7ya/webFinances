import { storageKeys } from "../../../shared/config/storage.ts";
import { useState } from "react";
import type { Schedule } from "./schedule";

const key = storageKeys.schedules;
export function useSchedules() {
  const [rules, setRules] = useState<Schedule[]>(() =>
    JSON.parse(localStorage.getItem(key) ?? "[]"),
  );
  const [scheduleError, setError] = useState(false);
  function persist(next: Schedule[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
    setRules(next);
  }
  function saveRule(rule: Schedule) {
    persist(
      rules.some((r) => r.id === rule.id)
        ? rules.map((r) => (r.id === rule.id ? rule : r))
        : [rule, ...rules],
    );
  }
  function removeRule(id: string) {
    persist(rules.filter((rule) => rule.id !== id));
  }
  return { rules, saveRule, removeRule, scheduleError };
}
