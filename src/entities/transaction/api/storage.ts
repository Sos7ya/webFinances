import { storageKeys } from "../../../shared/config/storage.ts";
import type { Transaction } from "../model/types";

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

export function loadTransactions(): Transaction[] {
  const saved = localStorage.getItem(storageKey);
  if (saved !== null) return JSON.parse(saved);
  const legacy = localStorage.getItem("webfinance.entries.v1");
  return legacy ? migrateLegacyRows(JSON.parse(legacy) ?? []) : [];
}

export function saveTransactions(rows: Transaction[]) {
  localStorage.setItem(storageKey, JSON.stringify(rows));
}
