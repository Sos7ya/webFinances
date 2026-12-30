export const kinds = ["Ипотека", "Кредит", "Рассрочка", "Личный долг"] as const;
export type Debt = {
  id: string;
  title: string;
  kind: (typeof kinds)[number];
  original: number;
  opening: number;
  payment: number;
  first: string;
  /** Годовая ставка в сотых долях процента. */
  rate: number;
  changes: Record<string, number>;
  reservations?: Record<string, number>;
};
type LedgerRow = {
  debtId?: string;
  principal?: number;
  scheduleId?: string;
  date: string;
  amount: number;
};
export type Installment = {
  date: string;
  amount: number;
  principal: number;
  remaining: number;
  paid: boolean;
  early: boolean;
};

function dueDate(first: string, offset: number) {
  const [year, month, day] = first.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + offset, 0));
  last.setUTCDate(Math.min(day, last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}

function monthlyInterest(remaining: number, rate: number) {
  return Number((BigInt(remaining) * BigInt(rate) + 60000n) / 120000n);
}

export function projectDebt(debt: Debt, rows: LedgerRow[]) {
  const payments = rows
    .filter((row) => row.debtId === debt.id)
    .reverse()
    .sort((a, b) => a.date.localeCompare(b.date));
  let balance = debt.opening;
  let offset = 0;
  const history: Installment[] = payments.map((row) => {
    const principal = row.principal ?? 0;
    balance -= principal;
    if (row.scheduleId) offset++;
    return {
      date: row.date,
      principal,
      amount: -row.amount,
      remaining: balance,
      paid: true,
      early: !row.scheduleId,
    };
  });
  let remaining = balance;
  const pending: Installment[] = [];
  let problem = "";
  let payment = debt.payment;
  for (let i = 0; remaining > 0; i++) {
    if (i >= 1200) {
      problem = "Срок превышает 100 лет. Увеличьте платёж.";
      break;
    }
    const index = offset + i;
    const date = dueDate(debt.first, index);
    payment = debt.changes[date] ?? payment;
    // Учитываем изменения, уже вступившие в силу до первого неоплаченного взноса.
    if (i === 0) {
      const latest = Object.keys(debt.changes)
        .filter((d) => d <= date)
        .sort()
        .at(-1);
      if (latest) payment = debt.changes[latest];
    }
    const interest = monthlyInterest(remaining, debt.rate);
    if (payment <= interest) {
      problem = "Платёж должен превышать месячные проценты.";
      break;
    }
    const principal = Math.min(remaining, payment - interest);
    remaining -= principal;
    pending.push({
      date,
      principal,
      amount: principal + interest,
      remaining,
      paid: false,
      early: false,
    });
  }
  return { debt, balance, history, pending, problem };
}
export type Projection = ReturnType<typeof projectDebt>;

export function plannedPayments(projections: Projection[]) {
  return projections.flatMap(({ debt, pending, history }) =>
    [...history.filter((item) => !item.early), ...pending].map((item) => ({
      scheduleId: debt.id,
      debtId: debt.id,
      principal: item.principal,
      title: debt.title,
      category: "Обязательства" as const,
      date: item.date,
      amount: -item.amount,
      status: item.paid ? ("done" as const) : ("pending" as const),
      reserved: !item.paid && debt.reservations?.[item.date] === item.amount,
      blocked: !item.paid && item !== pending[0],
    })),
  );
}

export function prepay(
  projection: Projection,
  principal: number,
  date: string,
  interest = 0,
) {
  if (
    !Number.isSafeInteger(principal) ||
    principal <= 0 ||
    principal > projection.balance ||
    !Number.isSafeInteger(interest) ||
    interest < 0
  )
    return null;
  if (projection.pending[0]?.date < date) return null;
  return {
    debtId: projection.debt.id,
    title: projection.debt.title + " · Досрочно",
    category: "Обязательства" as const,
    date,
    principal,
    amount: -(principal + interest),
  };
}

// Подбираем платёж в копейках с тем же округлением процентов, что и в графике.
export function reducePayment(
  { debt, balance, pending, problem }: Projection,
  principal: number,
): Debt | null {
  const remaining = balance - principal;
  if (
    problem ||
    !pending.length ||
    !Number.isSafeInteger(principal) ||
    principal <= 0 ||
    remaining < pending.length
  )
    return null;
  const interest = (value: number) => monthlyInterest(value, debt.rate);
  let low = interest(remaining) + 1;
  let high = remaining + interest(remaining);
  while (low < high) {
    const amount = low + Math.floor((high - low) / 2);
    let left = remaining;
    for (let i = 0; i < pending.length && left > 0; i++)
      left -= amount - interest(left);
    if (left > 0) low = amount + 1;
    else high = amount;
  }
  // Сохраняем историю изменений, заменяя только будущую часть графика.
  const changes = Object.fromEntries(
    Object.entries(debt.changes).filter(([date]) => date < pending[0].date),
  );
  let left = remaining;
  let previous = 0;
  for (const [i, item] of pending.entries()) {
    const fee = interest(left);
    // Оставляем хотя бы одну копейку основного долга на каждый следующий месяц.
    const amount = Math.min(low, fee + left - (pending.length - i - 1));
    if (amount !== previous && (i === 0 || i < pending.length - 1))
      changes[item.date] = amount;
    previous = amount;
    left -= amount - fee;
  }
  return { ...debt, changes };
}
