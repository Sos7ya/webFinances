import type { Occurrence } from "@/entities/transaction";

type Event = {
  title: string;
  date: string;
  amount: number;
  reserved?: boolean;
  kind: "operation" | "debt" | "saving";
};
export type ForecastDay = {
  date: string;
  opening: number;
  income: number;
  expenses: number;
  contributions: number;
  balance: number;
  reserved: number;
  paymentReserve: number;
  available: number;
  events: Event[];
};

type Input = {
  today: string;
  days: number;
  balance: number;
  reserved: number;
  paymentReserve?: number;
  payments: Occurrence[];
  contributions: Pick<Event, "title" | "date" | "amount">[];
};

export function dateAfter(date: string, offset: number) {
  const result = new Date(date + "T00:00:00Z");
  result.setUTCDate(result.getUTCDate() + offset);
  return result.toISOString().slice(0, 10);
}

export function isProjected(item: Occurrence, today: string) {
  return (
    item.status === "pending" &&
    (!!item.debtId || !!item.reserved || item.date >= today)
  );
}

export function closingBalance(input: Omit<Input, "days">) {
  let { balance, paymentReserve = 0, reserved } = input;
  for (const item of input.payments) {
    if (!isProjected(item, input.today)) continue;
    balance += item.amount;
    if (item.reserved) paymentReserve += item.amount;
  }
  for (const contribution of input.contributions)
    reserved += contribution.amount;
  return { balance, available: balance - reserved - paymentReserve };
}

export function calculateForecast(input: Input) {
  const { today, days, payments, contributions } = input;
  validatePeriod(days);
  const events = new Map<string, Event[]>();
  function append(event: Event) {
    const day = event.date < today ? today : event.date;
    const list = events.get(day) ?? [];
    list.push(event);
    events.set(day, list);
  }
  for (const item of payments) {
    if (!isProjected(item, today)) continue;
    append({
      title: item.title,
      date: item.date,
      amount: item.amount,
      reserved: item.reserved,
      kind: item.debtId ? "debt" : "operation",
    });
  }
  for (const item of contributions) append({ ...item, kind: "saving" });

  let { balance, reserved, paymentReserve = 0 } = input;
  const timeline: ForecastDay[] = [];
  for (let i = 0; i < days; i++) {
    const date = dateAfter(today, i);
    const entries = events.get(date) ?? [];
    const opening = balance;
    let income = 0,
      expenses = 0,
      savings = 0;
    for (const entry of entries) {
      if (entry.kind === "saving") savings += entry.amount;
      else if (entry.amount > 0) income += entry.amount;
      else {
        expenses -= entry.amount;
        if (entry.reserved) paymentReserve += entry.amount;
      }
    }
    balance += income - expenses;
    reserved += savings;
    timeline.push({
      date,
      opening,
      income,
      expenses,
      contributions: savings,
      balance,
      reserved,
      paymentReserve,
      available: balance - reserved - paymentReserve,
      events: entries,
    });
  }
  const minimum = timeline.reduce((low, day) =>
    day.available < low.available ? day : low,
  );
  const firstGap = timeline.find((day) => day.balance < 0);
  const firstShortfall = timeline.find((day) => day.available < 0);
  return {
    timeline,
    minimum,
    firstGap,
    firstShortfall,
    last: timeline[days - 1],
    initial: input.balance,
    initialAvailable:
      input.balance - input.reserved - (input.paymentReserve ?? 0),
  };
}
export type Forecast = ReturnType<typeof calculateForecast>;

export function validatePeriod(days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 365)
    throw new RangeError("Период прогноза от 1 до 365 дней");
}
