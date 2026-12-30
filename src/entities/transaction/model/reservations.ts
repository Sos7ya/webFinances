import { occurrences, type Schedule, type Occurrence } from "./schedule.ts";
import type { Transaction } from "./types";

type Owner = { id: string; reservations?: Record<string, number> };

export function toggleReservation<T extends Owner>(
  owner: T,
  item: Occurrence,
  available: number,
): T {
  if (
    item.status !== "pending" ||
    item.scheduleId !== owner.id ||
    item.amount >= 0 ||
    (!item.debtId && item.category !== "Подписки")
  )
    return owner;
  const reservations = { ...owner.reservations };
  if (reservations[item.date] === -item.amount) delete reservations[item.date];
  else {
    if (-item.amount > available) return owner;
    reservations[item.date] = -item.amount;
  }
  return { ...owner, reservations };
}

// При изменении даты, тарифа или графика старые отметки не должны вернуться.
export function keepReservations<T extends Owner>(
  owner: T,
  payments: Occurrence[],
): T {
  if (!owner.reservations) return owner;
  return {
    ...owner,
    reservations: Object.fromEntries(
      payments
        .filter(
          (item) =>
            item.scheduleId === owner.id &&
            item.reserved &&
            item.status === "pending",
        )
        .map((item) => [item.date, -item.amount]),
    ),
  };
}

export function subscriptionReserves(rule: Schedule, rows: Transaction[]) {
  const months = new Set(
    Object.keys(rule.reservations ?? {}).map((date) => date.slice(0, 7)),
  );
  return [...months].flatMap((month) =>
    occurrences([rule], rows, month).filter((item) => item.reserved),
  );
}
