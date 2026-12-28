import { useState } from "react";
import { storageKeys } from "@/shared/config/storage";
import type { Goal } from "./goal";

export function useGoals() {
  const [goals, setGoals] = useState<Goal[]>(() =>
    JSON.parse(localStorage.getItem(storageKeys.goals) ?? "[]"),
  );
  const [goalError, setGoalError] = useState(false);
  function persist(next: Goal[]) {
    try {
      localStorage.setItem(storageKeys.goals, JSON.stringify(next));
      setGoalError(false);
    } catch {
      setGoalError(true);
    }
    setGoals(next);
  }
  function saveGoal(goal: Goal) {
    persist(
      goals.some((item) => item.id === goal.id)
        ? goals.map((item) => (item.id === goal.id ? goal : item))
        : [goal, ...goals],
    );
  }
  function removeGoal(id: string) {
    persist(goals.filter((item) => item.id !== id));
  }
  return { goals, goalError, saveGoal, removeGoal };
}
