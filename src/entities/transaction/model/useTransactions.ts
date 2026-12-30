import { useEffect, useRef, useState } from "react";
import { readHistory, saveTransactions } from "../api/storage";
import {
  updateManual,
  removeManual,
  undoRemoval,
  type Removal,
} from "./history";
import type {
  StoredTransaction,
  Transaction,
  TransactionFields,
} from "./types";

export function useTransactions() {
  const [initial] = useState(readHistory);
  const version = useRef(initial.version);
  const [rows, setRows] = useState(initial.rows);
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState<Removal | null>(null);

  useEffect(() => {
    // Сохраняем ID старых записей один раз, даже при повторном эффекте StrictMode.
    if (!initial.migrated || version.current !== initial.version) return;
    try {
      version.current = saveTransactions(initial.rows, initial.version);
    } catch {
      setError(
        "Не удалось сохранить идентификаторы операций. Скачайте резервную копию.",
      );
    }
  }, [initial]);

  function persist(next: StoredTransaction[] | null) {
    if (!next) return "Операция недоступна для изменения.";
    try {
      version.current = saveTransactions(next, version.current);
    } catch (reason) {
      return reason instanceof Error && !(reason instanceof DOMException)
        ? reason.message
        : "Не удалось сохранить изменения. Проверьте хранилище браузера.";
    }
    setRows(next);
    setError("");
    return "";
  }

  function addTransaction(row: Transaction) {
    const next = [{ ...row, id: crypto.randomUUID() }, ...rows];
    const message = persist(next);
    if (message) {
      setRows(next);
      setError(
        message +
          " Новые данные доступны в этой вкладке. Скачайте резервную копию.",
      );
    }
  }

  function updateTransaction(id: string, fields: TransactionFields) {
    return persist(updateManual(rows, id, fields));
  }
  function removeTransaction(id: string) {
    const result = removeManual(rows, id);
    if (!result) return "Эту операцию нельзя удалить.";
    const message = persist(result.rows);
    if (!message) setRemoved(result.removal);
    return message;
  }
  function undoDelete() {
    if (!removed) return;
    const message = persist(undoRemoval(rows, removed));
    if (message) setError(message);
    else setRemoved(null);
  }
  return {
    rows,
    addTransaction,
    updateTransaction,
    removeTransaction,
    removed,
    undoDelete,
    dismissRemoval: () => setRemoved(null),
    error,
  };
}
