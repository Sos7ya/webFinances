import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateForecast } from "../src/features/forecast/model/calculate.ts";
import { plannedSavings } from "../src/entities/goal/model/goal.ts";
import {
  plannedPayments,
  projectDebt,
} from "../src/entities/debt/model/debt.ts";
import {
  occurrences,
  confirmOccurrence,
} from "../src/entities/transaction/model/schedule.ts";
import { monthlyReport } from "../src/entities/transaction/model/report.ts";

const input = {
  today: "2024-01-30",
  days: 3,
  balance: 1000,
  reserved: 0,
  payments: [],
  contributions: [],
};
test("План учитывает факт ровно один раз, исключает пропуски и прошлые операции", () => {
  const rule = {
    id: "r",
    title: "Проезд",
    date: "2024-01-28",
    category: "Транспорт",
    interval: "daily",
    amount: -100,
    skipped: ["2024-01-31"],
    changes: [{ from: "2024-02-01", amount: -125 }],
  };
  const today = occurrences([rule], [], "2024-01").find(
    (d) => d.date === input.today,
  );
  const rows = [confirmOccurrence(today, [], input.today)];
  const balance = monthlyReport(rows, "2024-01", 30, 1000).balance;
  const payments = ["2024-01", "2024-02"].flatMap((m) =>
    occurrences([rule], rows, m),
  );
  const result = calculateForecast({ ...input, balance, payments });
  assert.deepEqual(
    result.timeline.map((day) => day.balance),
    [900, 900, 775],
  );
  assert.equal(result.last.expenses, 125);
});
test("Просроченный долг переносится на сегодня, будущие платежи учитываются по графику", () => {
  const debt = {
    id: "d",
    title: "Ремонт",
    kind: "Кредит",
    original: 1000,
    opening: 1000,
    payment: 600,
    first: "2024-01-15",
    rate: 0,
    changes: {},
  };
  const payments = plannedPayments([projectDebt(debt, [])]);
  const { timeline, last } = calculateForecast({
    ...input,
    payments,
    days: 17,
  });
  assert.equal(timeline[0].balance, 400);
  assert.equal(timeline[0].events[0].date, debt.first);
  assert.equal(last.date, "2024-02-15");
  assert.equal(last.balance, 0);
});
test("Взносы учитывают уже внесённое, округление и срок, не меняя цель и баланс", () => {
  const goal = {
    title: "Отпуск",
    target: 1000,
    deadline: "2024-03-10",
    entries: [{ date: "2024-01-01", amount: 100 }],
  };
  const contributions = plannedSavings(
    [
      goal,
      { ...goal, deadline: undefined },
      { ...goal, deadline: "2024-01-20" },
    ],
    input.today,
    "2024-04-30",
  );
  assert.deepEqual(
    contributions.map((c) => [c.date, c.amount]),
    [
      ["2024-01-31", 234],
      ["2024-02-29", 333],
      ["2024-03-10", 333],
    ],
  );
  assert.equal(goal.entries.length, 1);
  const { last, firstShortfall } = calculateForecast({
    ...input,
    days: 60,
    reserved: 100,
    contributions,
  });
  assert.equal(last.balance, 1000);
  assert.equal(last.available, 0);
  assert.equal(firstShortfall, undefined);
});
test("Дефицит свободных денег предшествует кассовому разрыву, затем поступает доход", () => {
  const payments = [-700, -301, 900].map((amount, i) => ({
    status: "pending",
    amount,
    date: ["2024-01-30", "2024-01-31", "2024-02-01"][i],
  }));
  const result = calculateForecast({ ...input, payments, reserved: 400 });
  assert.equal(result.firstShortfall.date, input.today);
  assert.equal(result.firstGap.date, "2024-01-31");
  assert.equal(result.minimum.available, -401);
  assert.equal(result.last.opening, -1);
  assert.equal(result.last.available, 499);
});
test("Без событий остаток постоянен, период включает сегодня и переход года", () => {
  const result = calculateForecast({
    ...input,
    today: "2023-12-31",
    days: 365,
  });
  assert.equal(result.timeline.length, 365);
  assert.equal(result.last.date, "2024-12-29");
  assert.ok(result.timeline.every((day) => day.available === input.balance));
  for (const days of [0, 1.5, 366])
    assert.throws(() => calculateForecast({ ...input, days }), RangeError);
});
