import type { Goal } from "@/entities/goal";
import type { Profile } from "@/entities/profile";
import type { Schedule, Transaction } from "@/entities/transaction";
import type { Debt } from "@/entities/debt";
import { storageKeys } from "../../../shared/config/storage.ts";

export type Snapshot = {
  profile: Profile | null;
  transactions: Transaction[];
  schedules: Schedule[];
  debts: Debt[];
  goals: Goal[];
};

export function serializeBackup(data: Snapshot) {
  return JSON.stringify(
    {
      format: "webfinance",
      version: 2,
      exportedAt: new Date().toISOString(),
      data,
    },
    null,
    2,
  );
}

export function restoreBackup(data: Snapshot, storage: Storage) {
  const entries = (Object.keys(storageKeys) as (keyof Snapshot)[]).map(
    (field) => {
      const key = storageKeys[field];
      return {
        key,
        previous: storage.getItem(key),
        next: data[field] === null ? null : JSON.stringify(data[field]),
      };
    },
  );
  // Write shrinking entries first. Reverse order frees space for rollback on quota errors.
  const delta = (item: (typeof entries)[number]) =>
    (item.next?.length ?? 0) - (item.previous?.length ?? 0);
  entries.sort((a, b) => delta(a) - delta(b));
  const written: typeof entries = [];
  function set(key: string, value: string | null) {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  }
  try {
    for (const item of entries) {
      if (item.previous === item.next) continue;
      set(item.key, item.next);
      written.push(item);
    }
  } catch {
    for (const item of written.reverse()) set(item.key, item.previous);
    throw new Error(
      "Не удалось сохранить копию. Проверьте свободное место в браузере.",
    );
  }
}
