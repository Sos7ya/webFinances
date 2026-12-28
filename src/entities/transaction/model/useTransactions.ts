import { useState } from "react";
import { loadTransactions, saveTransactions } from "../api/storage";
import type { Transaction } from "./types";

export function useTransactions() {
  const [rows, setRows] = useState(loadTransactions);
  const [error, setError] = useState(false);
  function addTransaction(row: Transaction) {
    const next = [row, ...rows];
    try {
      saveTransactions(next);
      setError(false);
    } catch {
      setError(true);
    }
    setRows(next);
  }
  return { rows, addTransaction, error };
}
