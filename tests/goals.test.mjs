import { test } from "node:test";
import assert from "node:assert/strict";
import {
  moveSavings,
  savingsSummary,
  goalProgress,
  saved,
} from "../src/entities/goal/model/goal.ts";
import { monthlyReport } from "../src/entities/transaction/model/report.ts";

const goal = {
  id: "travel",
  title: "Отпуск",
  target: 300001,
  deadline: "2027-02-28",
  entries: [],
};
const today = "2026-12-28";

test("Взносы на разные цели и возвраты не меняют баланс и статистику", () => {
  const report = monthlyReport([], "2026-12", 28, 200000);
  const first = moveSavings(goal, 120000, today, report.balance);
  const second = moveSavings({ ...goal, id: "reserve" }, 50000, today, 80000);
  assert.deepEqual(savingsSummary([first, second], report.balance), {
    reserved: 170000,
    available: 30000,
  });
  const released = moveSavings(first, -20000, today, 30000);
  assert.deepEqual(savingsSummary([released, second], report.balance), {
    reserved: 150000,
    available: 50000,
  });
  assert.equal(saved(first), 120000);
  assert.equal(report.balance, 200000);
  assert.equal(report.expenses.at(-1), 0);
  assert.equal(report.income.at(-1), 0);
});

test("Нельзя зарезервировать лишнее или вернуть больше накопленного", () => {
  for (const amount of [0, 1.5, -1, NaN, 50001])
    assert.throws(() => moveSavings(goal, amount, today, 50000));
  assert.throws(() => moveSavings(goal, goal.target + 1, today, 999999));
  const funded = moveSavings(goal, 50000, today, 50000);
  assert.equal(savingsSummary([funded], 40000).available, -10000);
  assert.equal(saved(moveSavings(funded, -10000, today, -10000)), 40000);
});
test("План учитывает взносы текущего месяца и переход через Новый год", () => {
  assert.equal(goalProgress(goal, today).due, 100001);
  const funded = moveSavings(goal, 60000, today, 60000);
  assert.equal(goalProgress(funded, today).due, 40001);
  assert.equal(goalProgress(funded, "2027-01-01").due, 120001);
  assert.equal(goalProgress(funded, "2027-02-28").due, 240001);
  assert.equal(goalProgress(funded, "2027-03-01").overdue, true);
  assert.equal(goalProgress({ ...goal, deadline: undefined }, today).due, null);
});
test("Цель достигается при полном накоплении и снова активна после возврата", () => {
  const complete = moveSavings(goal, goal.target, today, goal.target);
  assert.equal(goalProgress(complete, today).percent, 100);
  assert.equal(goalProgress(complete, "2027-03-01").overdue, false);
  assert.equal(
    goalProgress(moveSavings(complete, -1, today, 0), today).remaining,
    1,
  );
});
