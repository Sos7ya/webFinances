import type { StoredTransaction, Category } from "./types";

export function monthlyReport(
  rows: StoredTransaction[],
  month: string,
  days: number,
  openingBalance = 0,
) {
  const transactions = rows
    .filter((row) => row.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));
  const income = Array<number>(days + 1).fill(0);
  const expenses = Array<number>(days + 1).fill(0);
  const amounts = new Map<Category, number>();
  for (const { date, amount, category } of transactions) {
    const day = Number(date.slice(-2));
    if (amount > 0) income[day] += amount;
    else if (amount < 0) {
      expenses[day] -= amount;
      amounts.set(category, (amounts.get(category) ?? 0) - amount);
    }
  }
  for (let day = 1; day <= days; day++) {
    income[day] += income[day - 1];
    expenses[day] += expenses[day - 1];
  }
  const groups = Array.from(amounts, ([name, value]) => ({ name, value })).sort(
    (a, b) => b.value - a.value,
  );
  return {
    transactions,
    balance: rows.reduce((total, row) => total + row.amount, openingBalance),
    income,
    expenses,
    groups,
  };
}

export type Report = ReturnType<typeof monthlyReport>;
