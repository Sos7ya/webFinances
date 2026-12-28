import { test } from "node:test";
import assert from "node:assert/strict";
import { monthlyReport } from "../src/entities/transaction/model/report.ts";
import { reportingDays } from "../src/shared/lib/date.ts";

const rows = [
  { date: "2024-01-31", amount: 10000, category: "Зарплата", title: "Аванс" },
  { date: "2024-02-01", amount: -125, category: "Продукты", title: "Хлеб" },
  { date: "2024-02-29", amount: -200, category: "Продукты", title: "Молоко" },
  { date: "2024-02-02", amount: 500, category: "Переводы", title: "Перевод" },
  { date: "2024-02-02", amount: -300, category: "Транспорт", title: "Метро" },
];

test("Баланс за всё время и операции выбранного месяца", () => {
  const report = monthlyReport(rows, "2024-02", 29);
  assert.equal(report.balance, 9875);
  assert.deepEqual(
    report.transactions.map((row) => row.title),
    ["Молоко", "Перевод", "Метро", "Хлеб"],
  );
  assert.equal(report.income.at(-1), 500);
  assert.equal(report.expenses.at(-1), 625);
  assert.equal(report.expenses[2], 425);
  assert.deepEqual(report.groups, [
    { name: "Продукты", value: 325 },
    { name: "Транспорт", value: 300 },
  ]);
});

test("Месяц без операций сохраняет общий баланс", () => {
  const report = monthlyReport(rows, "2024-03", 1);
  assert.equal(report.balance, 9875);
  assert.deepEqual(report.groups, []);
  assert.deepEqual(report.transactions, []);
  assert.deepEqual(report.expenses, [0, 0]);
  assert.deepEqual(report.income, [0, 0]);
});

test("Текущий месяц заканчивается сегодня, прошедший — в последний день месяца", () => {
  const today = new Date(2024, 2, 7);
  assert.equal(reportingDays("2024-03", today), 7);
  assert.equal(reportingDays("2024-02", today), 29);
  assert.equal(reportingDays("2023-02", today), 28);
});
