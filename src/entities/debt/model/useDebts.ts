import { storageKeys } from "../../../shared/config/storage.ts";
import { useState } from "react";
import type { Debt } from "./debt";

const key = storageKeys.debts;
export function useDebts() {
  const [debts, setDebts] = useState<Debt[]>(() =>
    JSON.parse(localStorage.getItem(key) ?? "[]"),
  );
  const [debtError, setError] = useState(false);
  function persist(next: Debt[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
    setDebts(next);
  }
  function saveDebt(debt: Debt) {
    persist(
      debts.some((d) => d.id === debt.id)
        ? debts.map((d) => (d.id === debt.id ? debt : d))
        : [debt, ...debts],
    );
  }
  function removeDebt(id: string) {
    persist(debts.filter((d) => d.id !== id));
  }
  return { debts, saveDebt, removeDebt, debtError };
}
