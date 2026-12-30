export type Goal = {
  id: string;
  title: string;
  target: number;
  deadline?: string;
  // Знак суммы определяет пополнение или возврат в доступный остаток.
  entries: { date: string; amount: number }[];
};

export function saved(goal: Goal) {
  return goal.entries.reduce((sum, entry) => sum + entry.amount, 0);
}

export function savingsSummary(goals: Goal[], balance: number) {
  const reserved = goals.reduce((sum, goal) => sum + saved(goal), 0);
  return { reserved, available: balance - reserved };
}

export function moveSavings(
  goal: Goal,
  amount: number,
  date: string,
  available: number,
): Goal {
  const total = saved(goal) + amount;
  if (!Number.isSafeInteger(amount) || !amount)
    throw new Error("Укажите сумму больше нуля.");
  if (total < 0) throw new Error("На цели нет такой суммы.");
  if (total > goal.target) throw new Error("Сумма превышает остаток до цели.");
  if (amount > 0 && amount > available)
    throw new Error("Недостаточно свободных денег.");
  return { ...goal, entries: [...goal.entries, { date, amount }] };
}

export function goalProgress(goal: Goal, today: string) {
  const total = saved(goal);
  const remaining = goal.target - total;
  const percent = Math.floor((total * 100) / goal.target);
  const overdue = !!goal.deadline && goal.deadline < today && remaining > 0;
  let due: number | null = null;
  if (goal.deadline && !overdue && remaining > 0) {
    const [year, month] = today.split("-").map(Number);
    const [endYear, endMonth] = goal.deadline.split("-").map(Number);
    const months = (endYear - year) * 12 + endMonth - month + 1;
    // Распределяем остаток на начало месяца и засчитываем уже внесённую часть.
    const thisMonth = goal.entries
      .filter((item) => item.date.startsWith(today.slice(0, 7)))
      .reduce((sum, item) => sum + item.amount, 0);
    const credited = Math.max(0, thisMonth);
    due = Math.max(0, Math.ceil((remaining + credited) / months) - credited);
  }
  return { total, remaining, percent, overdue, due };
}

// Прогнозные взносы не меняют фактическую историю цели.
export function plannedSavings(goals: Goal[], start: string, end: string) {
  const result: { title: string; amount: number; date: string }[] = [];
  for (const goal of goals) {
    if (!goal.deadline || goal.deadline < start) continue;
    let projected = goal;
    let month = start.slice(0, 7);
    while (month <= end.slice(0, 7) && month <= goal.deadline.slice(0, 7)) {
      const [year, m] = month.split("-").map(Number);
      const last = new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10);
      const date = goal.deadline < last ? goal.deadline : last;
      if (date > end) break;
      const { due, remaining } = goalProgress(projected, date);
      if (!remaining) break;
      if (due) {
        result.push({ title: goal.title, date, amount: due });
        projected = {
          ...projected,
          entries: [...projected.entries, { date, amount: due }],
        };
      }
      if (month === end.slice(0, 7)) break;
      month = new Date(Date.UTC(year, m, 1)).toISOString().slice(0, 7);
    }
  }
  return result;
}
