import {
  occurrences,
  shiftMonth,
  type Transaction,
  type Schedule,
  type Occurrence,
} from "@/entities/transaction";
import { plannedSavings, savingsSummary, type Goal } from "@/entities/goal";
import {
  calculateForecast,
  dateAfter,
  validatePeriod,
  closingBalance,
} from "./calculate";

type Inputs = {
  today: string;
  balance: number;
  rules: Schedule[];
  rows: Transaction[];
  goals: Goal[];
  installments: Occurrence[];
  reservations: Occurrence[];
};

function projection(input: Inputs, end: string) {
  const { today, balance, rules, rows, goals, installments, reservations } =
    input;
  const start = today.slice(0, 7);
  const payments = installments.filter((item) => item.date <= end);
  payments.push(
    ...reservations.filter(
      (item) => !item.debtId && item.date.slice(0, 7) < start,
    ),
  );
  for (
    let month = start;
    month <= end.slice(0, 7);
    month = shiftMonth(month, 1)
  ) {
    payments.push(...occurrences(rules, rows, month));
    if (month === end.slice(0, 7)) break;
  }
  return {
    today,
    balance,
    payments,
    paymentReserve: reservations.reduce((sum, item) => sum - item.amount, 0),
    reserved: savingsSummary(goals, balance).reserved,
    contributions: plannedSavings(goals, today, end),
  };
}

export function buildForecast(input: Inputs & { days: number }) {
  validatePeriod(input.days);
  return calculateForecast({
    ...projection(input, dateAfter(input.today, input.days - 1)),
    days: input.days,
  });
}

export function monthEnd(input: Inputs, month: string) {
  const [year, m] = month.split("-").map(Number);
  const end = new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10);
  if (end < input.today) {
    const later = input.rows.reduce(
      (sum, row) => (row.date > end ? sum + row.amount : sum),
      0,
    );
    return { balance: input.balance - later, available: null };
  }
  return closingBalance(projection(input, end));
}
