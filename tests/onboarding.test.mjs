import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBalance } from "../src/shared/lib/money.ts";
import { monthlyReport } from "../src/entities/transaction/model/report.ts";
import { loadTransactions } from "../src/entities/transaction/api/storage.ts";
import {
  initials,
  loadProfile,
  saveProfile,
} from "../src/entities/profile/index.ts";

test("Баланс можно пропустить или указать с копейками", () => {
  assert.equal(parseBalance(""), 0);
  assert.equal(parseBalance("12 500,75"), 1250075);
  assert.equal(parseBalance("-0.05"), -5);
  assert.equal(parseBalance("1,234"), null);
  assert.equal(parseBalance("12 34"), null);
});

test("Начальный баланс не попадает в месячные итоги и историю", () => {
  const report = monthlyReport(
    [
      {
        title: "Кофе",
        category: "Кафе и рестораны",
        amount: -20000,
        date: "2026-12-01",
      },
    ],
    "2026-12",
    1,
    1250075,
  );
  assert.equal(report.balance, 1230075);
  assert.equal(report.income.at(-1), 0);
  assert.equal(report.expenses.at(-1), 20000);
  assert.equal(report.transactions.length, 1);
});

test("Новый пользователь начинает без операций, профиль сохраняется отдельно", () => {
  const storage = new Map();
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  assert.equal(loadProfile(), null);
  assert.deepEqual(loadTransactions(), []);
  const profile = { name: "Анна Петрова", openingBalance: 1250075 };
  saveProfile(profile);
  assert.deepEqual(loadProfile(), profile);
  assert.equal(initials(profile.name), "АП");
  assert.deepEqual(loadTransactions(), []);
});
