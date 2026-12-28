import {
  occurrences,
  shiftMonth,
  type Transaction,
  type Schedule,
  type Occurrence,
} from "@/entities/transaction";
import { plannedSavings, savingsSummary, type Goal } from "@/entities/goal";
import { calculateForecast, dateAfter, validatePeriod } from "./calculate";

type Inputs = {
  today: string;
  days: number;
  balance: number;
  rules: Schedule[];
  rows: Transaction[];
  goals: Goal[];
  installments: Occurrence[];
};

export function buildForecast({
  today,
  days,
  balance,
  rules,
  rows,
  goals,
  installments,
}: Inputs) {
  validatePeriod(days);
  const end = dateAfter(today, days - 1);
  const payments = installments.filter((item) => item.date <= end);
  for (
    let month = today.slice(0, 7);
    month <= end.slice(0, 7);
    month = shiftMonth(month, 1)
  ) {
    payments.push(...occurrences(rules, rows, month));
  }
  return calculateForecast({
    today,
    days,
    balance,
    payments,
    reserved: savingsSummary(goals, balance).reserved,
    contributions: plannedSavings(goals, today, end),
  });
}
