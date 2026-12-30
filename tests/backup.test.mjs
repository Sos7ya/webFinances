import { test } from "node:test";
import assert from "node:assert/strict";
import {
  serializeBackup,
  restoreBackup,
} from "../src/features/backup/model/backup.ts";
import { parseBackup } from "../src/features/backup/model/validate.ts";
import { storageKeys } from "../src/shared/config/storage.ts";

const sample = {
  profile: { name: "Мария", openingBalance: 1300050 },
  transactions: [
    {
      title: "Квартира",
      category: "Обязательства",
      date: "2026-01-31",
      amount: -40000,
      debtId: "d",
      scheduleId: "d",
      principal: 39000,
    },
    {
      title: "Аванс",
      category: "Зарплата",
      date: "2026-01-15",
      amount: 600000,
      scheduleId: "s",
    },
  ],
  schedules: [
    {
      title: "Аванс",
      category: "Зарплата",
      date: "2026-01-15",
      amount: 600000,
      id: "s",
      interval: "monthly",
      skipped: ["2026-03-15"],
      changes: [{ from: "2026-02-01", amount: 700000 }],
    },
  ],
  goals: [
    {
      id: "g",
      title: "Отпуск",
      target: 500000,
      deadline: "2027-06-01",
      entries: [{ date: "2026-01-15", amount: 15000 }],
    },
  ],
  debts: [
    {
      id: "d",
      title: "Квартира",
      kind: "Ипотека",
      original: 150000,
      opening: 100000,
      payment: 40000,
      first: "2026-01-31",
      rate: 1200,
      changes: { "2026-03-31": 20000 },
    },
  ],
};
function mockStorage() {
  const values = new Map([["unrelated", "keep"]]);
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}
test("Экспорт и восстановление всех разделов без дублирования", () => {
  const copy = parseBackup(serializeBackup(sample));
  assert.deepEqual(copy.data, sample);
  const storage = mockStorage();
  restoreBackup(copy.data, storage);
  restoreBackup(copy.data, storage);
  for (const [field, key] of Object.entries(storageKeys)) {
    assert.deepEqual(JSON.parse(storage.getItem(key)), sample[field]);
  }
  assert.equal(storage.getItem("unrelated"), "keep");
});
test("Неверные версии, повреждённые записи и повторные подтверждения отклоняются", () => {
  assert.throws(() => parseBackup("{"));
  for (const mutate of [
    (f) => (f.version = 3),
    (f) => delete f.data.goals,
    (f) => (f.data.goals[0].entries[0].amount = -10),
    (f) => (f.data.goals[0].target = 1),
    (f) => (f.data.goals[0].deadline = "2027-02-29"),
    (f) => delete f.data.debts,
    (f) => (f.data.profile.name = " "),
    (f) => (f.data.transactions[0].date = "2026-02-30"),
    (f) => (f.data.transactions[0].amount = -123.456),
    (f) => (f.data.transactions[1].category = "Неизвестно"),
    (f) => f.data.transactions.push(f.data.transactions[0]),
    (f) => (f.data.schedules[0].changes[0].amount = -500),
    (f) => (f.data.debts[0].opening = 10),
    (f) => (f.data.debts[0].id = "s"),
    (f) => (f.data.debts[0].rate = 0.1),
  ]) {
    const file = JSON.parse(serializeBackup(sample));
    mutate(file);
    assert.throws(() => parseBackup(JSON.stringify(file)));
  }
});
test("Старые операции без профиля и удалённых расписаний не теряются", () => {
  const legacy = { ...sample, profile: null, debts: [], schedules: [] };
  const storage = mockStorage();
  restoreBackup(sample, storage);
  restoreBackup(parseBackup(serializeBackup(legacy)).data, storage);
  assert.equal(storage.getItem(storageKeys.profile), null);
  assert.deepEqual(
    JSON.parse(storage.getItem(storageKeys.transactions)),
    sample.transactions,
  );
  assert.equal(storage.getItem(storageKeys.debts), "[]");
});
test("Ошибка записи не оставляет частичный импорт", () => {
  const storage = mockStorage();
  storage.setItem(
    storageKeys.profile,
    JSON.stringify({ name: "До импорта", openingBalance: 0 }),
  );
  storage.setItem(storageKeys.debts, "[]");
  const before = new Map(storage.values);
  const write = storage.setItem;
  let count = 0;
  storage.setItem = (key, value) => {
    if (++count === 4) throw new Error("QuotaExceededError");
    write(key, value);
  };
  assert.throws(() => restoreBackup(sample, storage));
  assert.deepEqual(storage.values, before);
});

test("Копия первой версии загружается с пустым списком целей", () => {
  const file = JSON.parse(serializeBackup(sample));
  file.version = 1;
  delete file.data.goals;
  assert.deepEqual(parseBackup(JSON.stringify(file)).data, {
    ...sample,
    goals: [],
  });
});
test("Подписки и списания сохраняются в резервной копии", () => {
  const data = structuredClone(sample);
  const row = {
    title: "Кино",
    category: "Подписки",
    date: "2026-01-01",
    amount: -39900,
  };
  data.schedules.push({
    ...row,
    id: "sub",
    interval: "monthly",
    changes: [],
    skipped: [],
  });
  data.transactions.push({ ...row, scheduleId: "sub" });
  assert.deepEqual(parseBackup(serializeBackup(data)).data, data);
});
test("Резервы платежей сохраняются, неверные суммы и даты отклоняются", () => {
  const data = structuredClone(sample);
  data.debts[0].reservations = { "2026-02-28": 40000 };
  data.schedules.push({
    id: "cinema",
    title: "Кино",
    category: "Подписки",
    date: "2026-02-01",
    amount: -15000,
    interval: "monthly",
    skipped: [],
    changes: [],
    reservations: { "2026-02-01": 15000 },
  });
  assert.deepEqual(parseBackup(serializeBackup(data)).data, data);
  for (const invalid of [
    { "2026-02-30": 42 },
    { "2026-02-28": -1 },
    ["broken"],
  ]) {
    data.debts[0].reservations = invalid;
    assert.throws(() => parseBackup(serializeBackup(data)));
  }
});
