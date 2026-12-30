import { test } from "node:test";
import assert from "node:assert/strict";
import {
  identifyTransactions,
  updateManual,
  removeManual,
  undoRemoval,
} from "../src/entities/transaction/model/history.ts";
import {
  readHistory,
  saveTransactions,
} from "../src/entities/transaction/api/storage.ts";
import { monthlyReport } from "../src/entities/transaction/model/report.ts";
import { parseBackup } from "../src/features/backup/model/validate.ts";
import {
  serializeBackup,
  restoreBackup,
} from "../src/features/backup/model/backup.ts";
import { storageKeys } from "../src/shared/config/storage.ts";

const coffee = {
  title: "Кофе",
  category: "Кафе и рестораны",
  date: "2026-11-30",
  amount: -25050,
};
const income = {
  title: "Аванс",
  category: "Зарплата",
  date: "2026-12-01",
  amount: 80000,
};

function setup(rows) {
  const data = new Map([[storageKeys.transactions, JSON.stringify(rows)]]);
  globalThis.localStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

test("Две одинаковые покупки получают разные постоянные ID при переносе старой истории", () => {
  setup([coffee, coffee, { ...coffee, id: "existing" }]);
  const state = readHistory();
  assert.equal(state.migrated, true);
  assert.equal(new Set(state.rows.map((row) => row.id)).size, 3);
  assert.equal(state.rows[2].id, "existing");
  saveTransactions(state.rows, state.version);
  assert.equal(readHistory().migrated, false);
  assert.deepEqual(readHistory().rows, state.rows);
});
test("Редактирование меняет только выбранный факт, месяц, категорию и общий баланс", () => {
  const original = identifyTransactions([coffee, coffee]);
  const next = updateManual(original, original[1].id, income);
  assert.deepEqual(original[0], next[0]);
  assert.equal(original[1].amount, coffee.amount);
  assert.deepEqual(next[1], { ...income, id: original[1].id });
  const november = monthlyReport(next, "2026-11", 30, 100000);
  const december = monthlyReport(next, "2026-12", 31, 100000);
  assert.equal(november.expenses.at(-1), 25050);
  assert.equal(december.income.at(-1), 80000);
  assert.equal(december.balance, 154950);
  assert.equal(november.transactions.length, 1);
  assert.equal(december.transactions.length, 1);
});
test("Удаление и отмена возвращают запись с тем же ID на прежнее место без дублей", () => {
  const original = identifyTransactions([coffee, coffee, income]);
  const deletion = removeManual(original, original[1].id);
  assert.deepEqual(deletion.rows, [original[0], original[2]]);
  assert.equal(monthlyReport(deletion.rows, "2026-11", 30).balance, 54950);
  const [newer] = identifyTransactions([coffee]);
  const restored = undoRemoval([newer, ...deletion.rows], deletion.removal);
  assert.deepEqual(restored, [newer, ...original]);
  assert.equal(undoRemoval(restored, deletion.removal), null);
  assert.equal(removeManual(restored, "нет"), null);
});
test("Подтверждения расписаний, взносы и досрочные погашения защищены от ручных правок", () => {
  const rows = identifyTransactions([
    { ...coffee, scheduleId: "r" },
    { ...coffee, scheduleId: "d", debtId: "d" },
    { ...coffee, debtId: "d", category: "Обязательства" },
  ]);
  for (const row of rows) {
    assert.equal(updateManual(rows, row.id, income), null);
    assert.equal(removeManual(rows, row.id), null);
  }
});
test("Изменения в другой вкладке не затираются при сохранении устаревшего списка", () => {
  setup(identifyTransactions([coffee]));
  const first = readHistory();
  const changed = identifyTransactions([income, ...first.rows]);
  saveTransactions(changed, first.version);
  assert.throws(() => saveTransactions([], first.version), /другой вкладке/);
  assert.deepEqual(readHistory().rows, changed);
});
test("JSON сохраняет идентификаторы, старые копии читаются, повторы ID отклоняются", () => {
  setup([]);
  const data = {
    profile: { name: "Тест", openingBalance: 50000 },
    debts: [],
    goals: [],
    schedules: [],
    transactions: [coffee, coffee],
  };
  restoreBackup(parseBackup(serializeBackup(data)).data, localStorage);
  const { rows } = readHistory();
  const backup = serializeBackup({ ...data, transactions: rows });
  restoreBackup(parseBackup(backup).data, localStorage);
  assert.deepEqual(readHistory().rows, rows);
  for (const id of [rows[0].id, "", 42]) {
    assert.throws(
      () =>
        parseBackup(
          serializeBackup({
            ...data,
            transactions: [rows[0], { ...rows[1], id }],
          }),
        ),
      /идентификатор/,
    );
  }
});
