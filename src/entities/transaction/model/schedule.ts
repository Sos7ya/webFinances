import type { Transaction } from "./types";

export const intervals = {
  daily: "Каждый день",
  weekly: "Каждую неделю",
  monthly: "Каждый месяц",
  yearly: "Каждый год",
};
export type Interval = keyof typeof intervals;
export type Schedule = Omit<Transaction, "scheduleId"> & {
  id: string;
  interval: Interval;
  end?: string;
  changes: { from: string; amount: number }[];
  skipped: string[];
  reservations?: Record<string, number>;
};
export type Occurrence = Transaction & {
  scheduleId: string;
  blocked?: boolean;
  reserved?: boolean;
  status: "done" | "skipped" | "pending";
};

export function amountAt(rule: Schedule, date: string) {
  return (
    rule.changes.find((change) => change.from <= date)?.amount ?? rule.amount
  );
}

export function changeAmount(
  rule: Schedule,
  from: string,
  amount: number,
): Schedule {
  const changes = [
    ...rule.changes.filter((change) => change.from !== from),
    { from, amount },
  ];
  changes.sort((a, b) => b.from.localeCompare(a.from));
  return { ...rule, changes };
}

export function shiftMonth(month: string, offset: number) {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + offset, 1)).toISOString().slice(0, 7);
}

export function occurrences(
  rules: Schedule[],
  rows: Transaction[],
  month: string,
  installments: Occurrence[] = [],
) {
  const [year, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const result = installments.filter((item) => item.date.startsWith(month));
  const confirmed = new Map(
    rows
      .filter((row) => row.scheduleId)
      .map((row) => [row.scheduleId + ":" + row.date, row]),
  );
  // После переноса подписки уже подтверждённые списания остаются на своих датах.
  const subscriptions = new Set(
    rules.filter((rule) => rule.category === "Подписки").map((rule) => rule.id),
  );
  for (const row of confirmed.values()) {
    if (
      row.scheduleId &&
      subscriptions.has(row.scheduleId) &&
      row.date.startsWith(month)
    ) {
      result.push({ ...row, scheduleId: row.scheduleId, status: "done" });
    }
  }
  for (const rule of rules) {
    const firstDay = Number(rule.date.slice(8));
    for (let day = 1; day <= last; day++) {
      const date = month + "-" + String(day).padStart(2, "0");
      if (date < rule.date || (rule.end && date > rule.end)) continue;
      if (
        rule.interval === "weekly" &&
        (Date.parse(date) - Date.parse(rule.date)) % (7 * 86400000) !== 0
      )
        continue;
      if (
        rule.interval === "yearly" &&
        date.slice(5, 7) !== rule.date.slice(5, 7)
      )
        continue;
      // Короткий месяц не меняет исходный день следующих платежей.
      if (
        (rule.interval === "monthly" || rule.interval === "yearly") &&
        day !== Math.min(firstDay, last)
      )
        continue;
      const actual = confirmed.get(rule.id + ":" + date);
      if (actual && subscriptions.has(rule.id)) continue;
      const amount = actual?.amount ?? amountAt(rule, date);
      const skipped = rule.skipped.includes(date);
      result.push({
        scheduleId: rule.id,
        reserved:
          !actual &&
          !skipped &&
          rule.category === "Подписки" &&
          rule.reservations?.[date] === -amount,
        title: actual?.title ?? rule.title,
        category: rule.category,
        date,
        amount,
        status: actual ? "done" : skipped ? "skipped" : "pending",
      });
    }
  }
  return result.sort((a, b) => a.date.localeCompare(b.date));
}

export function confirmOccurrence(
  item: Occurrence,
  rows: Transaction[],
  today: string,
): Transaction | null {
  if (
    item.blocked ||
    item.status !== "pending" ||
    item.date > today ||
    rows.some(
      (row) => row.scheduleId === item.scheduleId && row.date === item.date,
    )
  )
    return null;
  const { status, blocked, reserved, ...transaction } = item;
  return transaction;
}

// Начинаем с ближайшего возможного месяца, пропускаем уже учтённые списания.
export function nextOccurrence(
  rule: Schedule,
  rows: Transaction[],
  today: string,
) {
  const start = rule.date > today ? rule.date : today;
  const confirmed = rows.filter(
    (row) => row.scheduleId === rule.id && row.date >= start,
  );
  let month =
    rule.interval === "yearly"
      ? start.slice(0, 4) + rule.date.slice(4, 7)
      : start.slice(0, 7);
  const step = rule.interval === "yearly" ? 12 : 1;
  for (let i = 0; i <= confirmed.length + rule.skipped.length + 1; i++) {
    if (rule.end && month > rule.end.slice(0, 7)) break;
    const next = occurrences([rule], confirmed, month).find(
      (item) => item.date >= start && item.status === "pending",
    );
    if (next) return next;
    if (month === "9999-12" || (step === 12 && month.startsWith("9999"))) break;
    month = shiftMonth(month, step);
  }
}

export function subscriptionAmount(
  rule: Schedule,
  rows: Transaction[],
  today: string,
) {
  return (
    nextOccurrence(rule, rows, today)?.amount ??
    amountAt(rule, rule.end ?? today)
  );
}

export function editSubscription(
  rule: Schedule,
  fields: Pick<Schedule, "title" | "amount" | "interval" | "date" | "end">,
  rows: Transaction[],
  today: string,
): Schedule {
  const { amount, ...details } = fields;
  const inRange = (date: string) =>
    date >= fields.date && (!fields.end || date <= fields.end);
  // При переносе начала переносим и тариф, действующий на эту дату.
  const updated = {
    ...rule,
    ...details,
    amount: fields.date > rule.date ? amountAt(rule, fields.date) : rule.amount,
    skipped: rule.skipped.filter(inRange),
    changes: rule.changes.filter((change) => inRange(change.from)),
  };
  if (amount === subscriptionAmount(rule, rows, today)) return updated;
  const next = nextOccurrence(updated, rows, today);
  const from =
    next?.date ?? updated.end ?? (updated.date > today ? updated.date : today);
  if (from === updated.date) {
    return {
      ...updated,
      amount,
      changes: updated.changes.filter((change) => change.from !== from),
    };
  }
  return changeAmount(updated, from, amount);
}
