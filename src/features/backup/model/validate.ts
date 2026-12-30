import type { Goal } from "@/entities/goal";
import type { Snapshot } from "./backup";
import type { Debt } from "@/entities/debt";
import type { Transaction, Schedule } from "@/entities/transaction";

// The v1 file format stores signed amounts in kopecks.
const expense = [
  "Продукты",
  "Покупки",
  "Кафе и рестораны",
  "Транспорт",
  "Развлечения",
  "Жильё",
  "Подписки",
  "Другое",
];
const income = ["Зарплата", "Переводы", "Прочие доходы"];
function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function text(value: unknown, max = 100): value is string {
  return (
    typeof value === "string" && value.trim() !== "" && value.length <= max
  );
}
function date(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const time = Date.parse(value);
  return (
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}
function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function validEntry(
  row: unknown,
): row is Transaction & Record<string, unknown> {
  if (
    !object(row) ||
    !text(row.title) ||
    !date(row.date) ||
    typeof row.amount !== "number" ||
    !Number.isSafeInteger(row.amount) ||
    row.amount === 0 ||
    typeof row.category !== "string"
  )
    return false;
  if (row.scheduleId !== undefined && !text(row.scheduleId)) return false;
  if (row.category === "Обязательства")
    return (
      text(row.debtId) &&
      positive(row.principal) &&
      row.principal <= -row.amount &&
      (row.scheduleId === undefined || row.scheduleId === row.debtId)
    );
  return (
    row.debtId === undefined &&
    row.principal === undefined &&
    (row.amount > 0 ? income : expense).includes(row.category)
  );
}

function validReservations(value: unknown) {
  return (
    value === undefined ||
    (object(value) &&
      Object.entries(value).every(
        ([key, amount]) => date(key) && positive(amount),
      ))
  );
}

function validSchedule(value: unknown): value is Schedule {
  if (
    !object(value) ||
    !validEntry(value) ||
    !validReservations(value.reservations) ||
    (value.reservations !== undefined && value.category !== "Подписки") ||
    value.debtId ||
    value.scheduleId ||
    !text(value.id) ||
    typeof value.interval !== "string" ||
    !["daily", "weekly", "monthly", "yearly"].includes(value.interval)
  )
    return false;
  if (value.end !== undefined && (!date(value.end) || value.end < value.date))
    return false;
  const inRange = (d: unknown): d is string =>
    date(d) && d >= value.date && (!value.end || d <= value.end);
  return (
    Array.isArray(value.skipped) &&
    value.skipped.every(inRange) &&
    Array.isArray(value.changes) &&
    value.changes.every(
      (change, i, list) =>
        object(change) &&
        inRange(change.from) &&
        typeof change.amount === "number" &&
        Number.isSafeInteger(change.amount) &&
        Math.sign(change.amount) === Math.sign(value.amount) &&
        (i === 0 || list[i - 1].from > change.from),
    )
  );
}
function validDebt(value: unknown): value is Debt {
  return (
    object(value) &&
    text(value.id) &&
    text(value.title, 70) &&
    typeof value.kind === "string" &&
    ["Ипотека", "Кредит", "Рассрочка", "Личный долг"].includes(value.kind) &&
    validReservations(value.reservations) &&
    positive(value.original) &&
    positive(value.opening) &&
    value.opening <= value.original &&
    positive(value.payment) &&
    date(value.first) &&
    value.first >= "1900-01-01" &&
    value.first <= "9899-12-31" &&
    typeof value.rate === "number" &&
    Number.isSafeInteger(value.rate) &&
    value.rate >= 0 &&
    value.rate <= 99900 &&
    object(value.changes) &&
    Object.entries(value.changes).every(([d, v]) => date(d) && positive(v))
  );
}

function validGoal(value: unknown): value is Goal {
  if (
    !object(value) ||
    !text(value.id) ||
    !text(value.title, 70) ||
    !positive(value.target) ||
    value.target > 99999999999 ||
    !Array.isArray(value.entries)
  )
    return false;
  if (value.deadline !== undefined && !date(value.deadline)) return false;
  let total = 0;
  for (const entry of value.entries) {
    if (
      !object(entry) ||
      !date(entry.date) ||
      typeof entry.amount !== "number" ||
      !Number.isSafeInteger(entry.amount) ||
      !entry.amount
    )
      return false;
    total += entry.amount;
    if (!Number.isSafeInteger(total) || total < 0) return false;
  }
  return total <= value.target;
}

export function parseBackup(source: string) {
  let file: unknown;
  try {
    file = JSON.parse(source.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error(
      "Не удалось прочитать JSON. Выберите файл экспорта WebFinance.",
    );
  }
  check(
    object(file) && file.format === "webfinance",
    "Это не резервная копия WebFinance.",
  );
  check(
    file.version === 1 || file.version === 2,
    "Версия резервной копии не поддерживается.",
  );
  check(
    typeof file.exportedAt === "string" &&
      Number.isFinite(Date.parse(file.exportedAt)) &&
      object(file.data),
    "Повреждён заголовок копии.",
  );
  const { profile, transactions, schedules, debts } = file.data;
  const goals = file.version === 1 ? [] : file.data.goals;
  check(
    Array.isArray(goals) &&
      goals.every(validGoal) &&
      new Set(goals.map((goal) => goal.id)).size === goals.length,
    "Некорректные цели или история накоплений.",
  );
  check(
    profile === null ||
      (object(profile) &&
        text(profile.name, 60) &&
        Number.isSafeInteger(profile.openingBalance)),
    "Некорректный профиль.",
  );
  check(
    Array.isArray(transactions) && transactions.every(validEntry),
    "Проверьте даты, категории и суммы операций.",
  );
  check(
    Array.isArray(schedules) && schedules.every(validSchedule),
    "Некорректные регулярные операции.",
  );
  check(
    Array.isArray(debts) && debts.every(validDebt),
    "Некорректные данные об обязательствах.",
  );
  check(
    profile !== null || transactions.length > 0,
    "В копии нет профиля и операций.",
  );
  const ids = new Set([...schedules, ...debts].map((item) => item.id));
  check(
    ids.size === schedules.length + debts.length,
    "В копии повторяются идентификаторы расписаний или долгов.",
  );
  const transactionIds = new Set<string>();
  const payments = new Set<string>();
  const balances = new Map(debts.map((debt) => [debt.id, debt.opening]));
  for (const row of transactions) {
    if ("id" in row) {
      check(
        text(row.id) && !transactionIds.has(row.id),
        "Некорректный или повторяющийся идентификатор операции.",
      );
      transactionIds.add(row.id);
    }
    if (row.scheduleId) {
      const key = row.scheduleId + ":" + row.date;
      check(
        !payments.has(key),
        "Повторное подтверждение платежа за одну дату.",
      );
      payments.add(key);
    }
    // История сохраняется даже после удаления долга или расписания.
    if (row.debtId && balances.has(row.debtId)) {
      const left = balances.get(row.debtId)! - row.principal!;
      check(left >= 0, "Сумма погашений превышает остаток долга.");
      balances.set(row.debtId, left);
    }
  }
  const data: Snapshot = {
    profile:
      profile === null
        ? null
        : {
            name: profile.name as string,
            openingBalance: profile.openingBalance as number,
          },
    transactions,
    schedules,
    debts,
    goals,
  };
  return { data, exportedAt: file.exportedAt };
}
