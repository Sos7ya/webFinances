import { storageKeys } from "../../../shared/config/storage.ts";
import { identifyTransactions } from "../model/history.ts";
import type { StoredTransaction, Transaction } from "../model/types";

const storageKey = storageKeys.transactions;

// В v1 новые операции добавлялись перед фиксированным набором из трёх месяцев.
function migrateLegacyRows(rows: Transaction[]) {
  const amounts = [
    -2450, -680, 85000, -1250, -3890, -299, -5720, -3551, -7660, -5720, 15000,
    -6950, -8230, 45000,
  ];
  const count = 3 * amounts.length;
  if (rows.length < count) return rows;
  const tail = rows.slice(-count);
  const matches = tail.every(({ amount }, i) => {
    const month = Math.floor(i / amounts.length);
    return amount === amounts[i % amounts.length] * (100 - month * 7);
  });
  return matches ? rows.slice(0, -count) : rows;
}

export function loadTransactions(
  saved = localStorage.getItem(storageKey),
): Transaction[] {
  if (saved !== null) return JSON.parse(saved);
  const legacy = localStorage.getItem("webfinance.entries.v1");
  return legacy ? migrateLegacyRows(JSON.parse(legacy) ?? []) : [];
}

export function readHistory() {
  const version = localStorage.getItem(storageKey);
  const source = loadTransactions(version);
  const rows = identifyTransactions(source);
  const migrated = rows.some(
    (row, i) => row.id !== (source[i] as Partial<StoredTransaction>).id,
  );
  return { version, rows, migrated };
}

export function saveTransactions(
  rows: StoredTransaction[],
  expected: string | null,
) {
  if (localStorage.getItem(storageKey) !== expected) {
    throw new Error(
      "История изменилась в другой вкладке. Обновите страницу перед повторной правкой.",
    );
  }
  const value = JSON.stringify(rows);
  localStorage.setItem(storageKey, value);
  return value;
}
