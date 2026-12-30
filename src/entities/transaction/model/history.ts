import type {
  StoredTransaction,
  Transaction,
  TransactionFields,
} from "./types";

export function identifyTransactions(rows: Transaction[]): StoredTransaction[] {
  const seen = new Set<string>();
  return rows.map((row) => {
    const current = "id" in row ? row.id : undefined;
    const id =
      typeof current === "string" && current.trim() && !seen.has(current)
        ? current
        : crypto.randomUUID();
    seen.add(id);
    return { ...row, id };
  });
}

export function isManual(row: Transaction) {
  return !row.scheduleId && !row.debtId && row.category !== "Обязательства";
}

export function updateManual(
  rows: StoredTransaction[],
  id: string,
  fields: TransactionFields,
) {
  const index = rows.findIndex((row) => row.id === id);
  if (
    index < 0 ||
    !isManual(rows[index]) ||
    fields.category === "Обязательства"
  )
    return null;
  const { title, date, category, amount } = fields;
  const next = rows.slice();
  next[index] = { ...rows[index], title, date, category, amount };
  return next;
}

export type Removal = { row: StoredTransaction; nextId?: string };

export function removeManual(rows: StoredTransaction[], id: string) {
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0 || !isManual(rows[index])) return null;
  const removal: Removal = { row: rows[index], nextId: rows[index + 1]?.id };
  return { rows: rows.filter((row) => row.id !== id), removal };
}

export function undoRemoval(
  rows: StoredTransaction[],
  { row, nextId }: Removal,
) {
  if (!isManual(row) || rows.some((item) => item.id === row.id)) return null;
  const index = rows.findIndex((item) => item.id === nextId);
  const next = rows.slice();
  next.splice(index < 0 ? next.length : index, 0, row);
  return next;
}
