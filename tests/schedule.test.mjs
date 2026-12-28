import { test } from "node:test";
import assert from "node:assert/strict";
import {
  nextOccurrence,
  editSubscription,
  subscriptionAmount,
  changeAmount,
  occurrences,
  confirmOccurrence,
  shiftMonth,
} from "../src/entities/transaction/model/schedule.ts";
import { monthlyReport } from "../src/entities/transaction/model/report.ts";
const rule = {
  id: "1",
  title: "Аренда",
  category: "Жильё",
  date: "2024-01-31",
  amount: -4000000,
  interval: "monthly",
  changes: [],
  skipped: [],
};
const dates = (r, m) => occurrences([r], [], m).map((item) => item.date);

test("Последний день февраля и возврат к 31 числу", () => {
  assert.deepEqual(dates(rule, "2024-02"), ["2024-02-29"]);
  assert.deepEqual(dates(rule, "2024-03"), ["2024-03-31"]);
  assert.deepEqual(dates(rule, "2025-02"), ["2025-02-28"]);
  assert.equal(shiftMonth("2024-12", 1), "2025-01");
  assert.equal(shiftMonth("2025-01", -1), "2024-12");
});
test("Еженедельный и ежедневный план соблюдают обе границы периода", () => {
  const weekly = { ...rule, interval: "weekly", end: "2024-02-14" };
  assert.deepEqual(dates(weekly, "2024-02"), ["2024-02-07", "2024-02-14"]);
  assert.deepEqual(dates({ ...weekly, interval: "daily" }, "2024-01"), [
    "2024-01-31",
  ]);
  assert.equal(dates({ ...weekly, interval: "daily" }, "2024-02").length, 14);
  assert.equal(dates(weekly, "2024-03").length, 0);
});
test("Ежегодная операция с 29 февраля", () => {
  const yearly = { ...rule, date: "2024-02-29", interval: "yearly" };
  assert.deepEqual(dates(yearly, "2025-02"), ["2025-02-28"]);
  assert.deepEqual(dates(yearly, "2025-03"), []);
});
test("Смена суммы по датам сохраняет фактические расходы", () => {
  const [item] = occurrences([rule], [], "2024-01");
  const row = confirmOccurrence(item, [], "2024-01-31");
  const revised = changeAmount(
    changeAmount(rule, "2024-03-01", -30000),
    "2024-01-31",
    -20000,
  );
  assert.equal(occurrences([revised], [row], "2024-01")[0].amount, rule.amount);
  assert.equal(occurrences([revised], [row], "2024-02")[0].amount, -20000);
  assert.equal(occurrences([revised], [row], "2024-03")[0].amount, -30000);
  assert.equal(monthlyReport([row], "2024-01", 31).expenses.at(-1), 4000000);
});
test("Будущие, повторные и пропущенные поступления не подтверждаются", () => {
  const income = {
    ...rule,
    title: "Аванс",
    category: "Зарплата",
    amount: 55500,
    skipped: ["2024-02-29"],
  };
  const [item] = occurrences([income], [], "2024-01");
  assert.equal(confirmOccurrence(item, [], "2024-01-30"), null);
  const row = confirmOccurrence(item, [], "2024-01-31");
  assert.equal(confirmOccurrence(item, [row], "2024-01-31"), null);
  assert.equal(occurrences([income], [row], "2024-01")[0].status, "done");
  assert.equal(
    confirmOccurrence(
      occurrences([income], [], "2024-02")[0],
      [],
      "2024-03-01",
    ),
    null,
  );
  assert.equal(monthlyReport([row], "2024-01", 31).income.at(-1), 55500);
});
test("Подписка учитывает подтверждение, пропуск, смену тарифа и окончание", () => {
  const subscription = {
    ...rule,
    category: "Подписки",
    amount: -40000,
    skipped: ["2024-02-29"],
    changes: [{ from: "2024-03-01", amount: -50000 }],
    end: "2024-03-31",
  };
  const first = nextOccurrence(subscription, [], rule.date);
  const row = confirmOccurrence(first, [], rule.date);
  const next = nextOccurrence(subscription, [row], rule.date);
  assert.equal(next.date, "2024-03-31");
  assert.equal(next.amount, -50000);
  assert.equal(row.category, "Подписки");
  assert.equal(nextOccurrence(subscription, [row], "2024-04-01"), undefined);
  assert.equal(
    nextOccurrence(
      { ...subscription, interval: "yearly", end: undefined },
      [],
      "2024-06-01",
    ).date,
    "2025-01-31",
  );
});

const cinema = {
  ...rule,
  title: "Кино",
  category: "Подписки",
  amount: -29900,
  skipped: ["2024-02-29", "2024-06-30"],
  changes: [
    { from: "2024-05-01", amount: -49900 },
    { from: "2024-02-01", amount: -34900 },
  ],
};
test("Изменение подписки сохраняет подтверждённое списание, пропуск и будущий тариф", () => {
  const paid = confirmOccurrence(
    nextOccurrence(cinema, [], rule.date),
    [],
    rule.date,
  );
  assert.equal(subscriptionAmount(cinema, [paid], rule.date), -34900);
  const updated = editSubscription(
    cinema,
    {
      title: "Кино и музыка",
      date: rule.date,
      interval: "monthly",
      amount: -39950,
    },
    [paid],
    rule.date,
  );
  assert.equal(updated.id, cinema.id);
  assert.equal(updated.end, undefined);
  const january = occurrences([updated], [paid], "2024-01");
  assert.equal(january.length, 1);
  assert.equal(january[0].title, "Кино");
  assert.equal(january[0].amount, -29900);
  assert.equal(january[0].status, "done");
  const march = nextOccurrence(updated, [paid], rule.date);
  assert.equal(march.date, "2024-03-31");
  assert.equal(march.title, "Кино и музыка");
  assert.equal(march.amount, -39950);
  assert.equal(nextOccurrence(updated, [paid], "2024-05-01").amount, -49900);
  assert.equal(cinema.changes.length, 2);
});
test("Перенос начала и конца подписки не удаляет факт и отсекает исключения вне периода", () => {
  const paid = confirmOccurrence(
    nextOccurrence(cinema, [], rule.date),
    [],
    rule.date,
  );
  const updated = editSubscription(
    cinema,
    {
      title: cinema.title,
      date: "2024-02-10",
      interval: "weekly",
      amount: -34900,
      end: "2024-02-25",
    },
    [paid],
    rule.date,
  );
  assert.deepEqual(updated.changes, []);
  assert.deepEqual(updated.skipped, []);
  assert.equal(updated.amount, -34900);
  assert.deepEqual(dates(updated, "2024-02"), [
    "2024-02-10",
    "2024-02-17",
    "2024-02-24",
  ]);
  assert.equal(occurrences([updated], [paid], "2024-01")[0].status, "done");
  assert.equal(nextOccurrence(updated, [paid], "2024-02-26"), undefined);
});
test("Переименование не создаёт лишний тариф и сохраняет исключения", () => {
  const updated = editSubscription(
    cinema,
    {
      title: "Фильмы",
      date: cinema.date,
      interval: cinema.interval,
      amount: -34900,
    },
    [],
    "2024-03-15",
  );
  assert.deepEqual(updated, { ...cinema, title: "Фильмы" });
});
