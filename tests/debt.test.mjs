import { test } from "node:test";
import assert from "node:assert/strict";
import {
  reducePayment,
  projectDebt,
  prepay,
  plannedPayments,
} from "../src/entities/debt/model/debt.ts";
import {
  occurrences,
  confirmOccurrence,
} from "../src/entities/transaction/model/schedule.ts";
import { monthlyReport } from "../src/entities/transaction/model/report.ts";

const debt = {
  id: "loan",
  title: "Ремонт",
  kind: "Кредит",
  original: 1500000,
  opening: 1000000,
  payment: 400000,
  first: "2024-01-31",
  rate: 1200,
  changes: {},
};
test("Проценты на остаток, високосный февраль и уменьшенный последний взнос", () => {
  const { pending, balance } = projectDebt(debt, []);
  assert.equal(balance, 1000000);
  assert.deepEqual(
    pending.map((item) => [
      item.date,
      item.amount,
      item.principal,
      item.remaining,
    ]),
    [
      ["2024-01-31", 400000, 390000, 610000],
      ["2024-02-29", 400000, 393900, 216100],
      ["2024-03-31", 218261, 216100, 0],
    ],
  );
});
test("Подтверждение в плане учитывает расход целиком, а долг уменьшает на основную часть", () => {
  const installments = plannedPayments([projectDebt(debt, [])]);
  const [first] = occurrences([], [], "2024-01", installments);
  assert.equal(confirmOccurrence(installments[1], [], "2024-03-01"), null);
  const row = confirmOccurrence(first, [], "2024-01-31");
  assert.equal(confirmOccurrence(first, [row], "2024-01-31"), null);
  assert.equal(monthlyReport([row], "2024-01", 31, 550000).balance, 150000);
  const result = projectDebt(debt, [row]);
  assert.equal(result.balance, 610000);
  assert.equal(result.pending[0].date, "2024-02-29");
  assert.equal(plannedPayments([result])[0].status, "done");
});
test("Досрочное погашение учитывается отдельно и закрывает долг без новых списаний", () => {
  const initial = projectDebt(debt, []);
  const part = prepay(initial, 600000, "2024-01-15", 3000);
  assert.equal(part.amount, -603000);
  const changed = projectDebt(debt, [part]);
  assert.equal(changed.pending.length, 2);
  assert.equal(changed.pending[0].principal, 396000);
  assert.equal(prepay(changed, 400001, "2024-01-16"), null);
  assert.equal(prepay(changed, 1, "2024-02-01"), null);
  const full = prepay(changed, 400000, "2024-01-16");
  const closed = projectDebt(debt, [full, part]);
  assert.equal(closed.balance, 0);
  assert.deepEqual(plannedPayments([closed]), []);
});
test("Изменение ежемесячной суммы действует после подтверждения выбранного платежа", () => {
  const revised = { ...debt, rate: 0, changes: { "2024-02-29": 250000 } };
  const items = plannedPayments([projectDebt(revised, [])]);
  const first = confirmOccurrence(items[0], [], "2024-01-31");
  const second = confirmOccurrence(
    plannedPayments([projectDebt(revised, [first])])[1],
    [first],
    "2024-02-29",
  );
  const { pending } = projectDebt(revised, [second, first]);
  assert.deepEqual(
    pending.map((item) => item.amount),
    [250000, 100000],
  );
});
test("Платёж меньше или равный процентам отклоняется", () => {
  assert.match(
    projectDebt({ ...debt, payment: 10000 }, []).problem,
    /проценты/,
  );
});
test("Досрочное погашение с уменьшением платежа сохраняет срок и историю", () => {
  const initial = projectDebt(debt, []);
  const paid = confirmOccurrence(
    plannedPayments([initial])[0],
    [],
    "2024-01-31",
  );
  const current = projectDebt(debt, [paid]);
  const early = prepay(current, 300000, "2024-02-05", 1000);
  const revised = reducePayment(current, early.principal);
  const result = projectDebt(revised, [early, paid]);
  assert.deepEqual(result.history[0], current.history[0]);
  assert.equal(result.balance, 310000);
  assert.equal(result.pending.length, 2);
  assert.equal(result.pending[0].amount, 157329);
  assert.equal(result.pending[1].date, "2024-03-31");
  assert.equal(result.pending[1].remaining, 0);
  assert.equal(plannedPayments([result])[1].amount, -157329);
  assert.deepEqual(debt.changes, {});
  assert.equal(projectDebt(debt, [early, paid]).pending.length, 1);
});
test("Пересчёт без процентов сохраняет дату при округлении и повторном погашении", () => {
  const original = { ...debt, rate: 0, changes: { "2024-02-29": 350000 } };
  const plan = projectDebt(original, []);
  const first = prepay(plan, 400000, "2024-01-01");
  const updated = reducePayment(plan, first.principal);
  const next = projectDebt(updated, [first]);
  assert.deepEqual(
    next.pending.map((i) => i.amount),
    [200000, 200000, 200000],
  );
  const second = prepay(next, 599996, "2024-01-02");
  const final = projectDebt(reducePayment(next, second.principal), [
    second,
    first,
  ]);
  assert.deepEqual(
    final.pending.map((i) => i.amount),
    [2, 1, 1],
  );
  for (const value of [0, -5, 0.5, 599999, 600000])
    assert.equal(reducePayment(next, value), null);
});
