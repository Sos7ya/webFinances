import { test } from "node:test";
import assert from "node:assert/strict";
import {
  keepReservations,
  subscriptionReserves,
  toggleReservation,
} from "../src/entities/transaction/model/reservations.ts";
import {
  confirmOccurrence,
  occurrences,
  changeAmount,
} from "../src/entities/transaction/model/schedule.ts";
import {
  plannedPayments,
  projectDebt,
  prepay,
} from "../src/entities/debt/model/debt.ts";
import {
  calculateForecast,
  closingBalance,
} from "../src/features/forecast/model/calculate.ts";

const rule = {
  id: "sub",
  title: "Музыка",
  date: "2026-12-31",
  interval: "monthly",
  category: "Подписки",
  amount: -5000,
  changes: [],
  skipped: [],
};
const [item] = occurrences([rule], [], "2026-12");
const held = toggleReservation(rule, item, 5000);
const [reserved] = subscriptionReserves(held, []);
test("Резерв относится к дате и снимается даже при недостатке свободных денег", () => {
  assert.equal(toggleReservation(rule, item, 4999), rule);
  assert.equal(
    toggleReservation(rule, { ...item, status: "done" }, 5000),
    rule,
  );
  assert.equal(
    toggleReservation(rule, { ...item, category: "Кафе и рестораны" }, 5000),
    rule,
  );
  assert.equal(reserved.reserved, true);
  assert.equal(occurrences([held], [], "2027-01")[0].reserved, false);
  assert.deepEqual(
    subscriptionReserves(toggleReservation(held, reserved, -100), []),
    [],
  );
  assert.equal(rule.reservations, undefined);
});
test("Пропуск, смена тарифа и подтверждение освобождают резерв подписки", () => {
  for (const updated of [
    { ...held, skipped: [item.date] },
    changeAmount(held, item.date, -7000),
  ]) {
    assert.deepEqual(
      keepReservations(updated, subscriptionReserves(updated, [])).reservations,
      {},
    );
  }
  const paid = confirmOccurrence(reserved, [], rule.date);
  assert.equal(paid.amount, -5000);
  assert.ok(!("reserved" in paid));
  assert.deepEqual(subscriptionReserves(held, [paid]), []);
});
test("Резерв отдельного взноса исчезает при досрочном погашении", () => {
  const debt = {
    id: "d",
    title: "Заём",
    opening: 6000,
    first: rule.date,
    payment: 3000,
    rate: 0,
    changes: {},
  };
  const [first, second] = plannedPayments([projectDebt(debt, [])]);
  const updated = toggleReservation(debt, second, 5000);
  const plan = projectDebt(updated, []);
  assert.equal(first.reserved, false);
  assert.equal(plannedPayments([plan])[1].reserved, true);
  const early = prepay(plan, 4000, "2026-12-30");
  const remaining = plannedPayments([projectDebt(updated, [early])]);
  assert.deepEqual(keepReservations(updated, remaining).reservations, {});
});
test("Резерв за рамками месяца остаётся, оплачиваемый резерв не вычитается дважды", () => {
  const input = {
    today: "2026-12-30",
    days: 2,
    balance: 20000,
    reserved: 1000,
    paymentReserve: 8000,
    payments: [
      reserved,
      { ...item, amount: 2000, category: "Зарплата" },
      { ...item, status: "skipped" },
      { ...item, status: "done" },
    ],
    contributions: [{ date: rule.date, amount: 1000, title: "Цель" }],
  };
  const result = calculateForecast(input);
  assert.equal(result.initialAvailable, 11000);
  assert.equal(result.timeline[0].available, 11000);
  assert.equal(result.last.paymentReserve, 3000);
  assert.equal(result.last.balance, 17000);
  assert.equal(result.last.available, 12000);
  assert.deepEqual(closingBalance(input), { balance: 17000, available: 12000 });
});
test("Просроченный резерв переносится на сегодня один раз", () => {
  const input = {
    today: "2027-01-01",
    days: 1,
    balance: 5000,
    reserved: 0,
    paymentReserve: 5000,
    payments: [reserved, item],
    contributions: [],
  };
  assert.deepEqual(closingBalance(input), { balance: 0, available: 0 });
  assert.equal(calculateForecast(input).last.paymentReserve, 0);
});
