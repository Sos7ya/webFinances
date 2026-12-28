import styles from "./AddTransaction.module.css";
import { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";
import {
  type Transaction,
  type Schedule,
  type Interval,
  intervals,
  subscriptionAmount,
  editSubscription,
  expenseCategories,
  incomeCategories,
} from "@/entities/transaction";
import { iso } from "@/shared/lib/date";

export function TransactionDialog({
  close,
  planMonth,
  subscription: isSubscription,
  editing,
  schedule,
  save,
}: {
  planMonth?: string;
  subscription?: boolean;

  schedule: (rule: Schedule) => void;
  close: () => void;
} & (
  | { editing: { rule: Schedule; rows: Transaction[] }; save?: never }
  | { editing?: never; save: (row: Transaction) => void }
)) {
  const subscription = isSubscription || !!editing;
  const existing = editing?.rule;
  const today = iso(new Date());
  const [date, setDate] = useState(
    existing?.date ??
      (planMonth && !today.startsWith(planMonth) ? planMonth + "-01" : today),
  );
  const [interval, setIntervalType] = useState<Interval | "">(
    existing?.interval ?? (planMonth || subscription ? "monthly" : ""),
  );
  const ref = useRef<HTMLDialogElement>(null);
  const [income, setIncome] = useState(false);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="transaction-heading">
      <div className="between">
        <h2 id="transaction-heading">
          {existing
            ? "Редактировать подписку"
            : subscription
              ? "Новая подписка"
              : interval
                ? "Регулярная операция"
                : "Новая операция"}
        </h2>
        <button aria-label="Закрыть" onClick={close}>
          <X />
        </button>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const data = Object.fromEntries(new FormData(event.currentTarget));
          const row = {
            title: String(data.title).trim(),
            category: (subscription
              ? "Подписки"
              : data.category) as Transaction["category"],
            date: String(data.date),
            amount: Math.round(Number(data.amount) * 100) * (income ? 1 : -1),
          };
          const end = String(data.end || "") || undefined;
          if (editing) {
            if (!interval) return;
            schedule(
              editSubscription(
                editing.rule,
                {
                  title: row.title,
                  date: row.date,
                  amount: row.amount,
                  interval,
                  end,
                },
                editing.rows,
                today,
              ),
            );
          } else if (interval)
            schedule({
              ...row,
              interval,
              id: crypto.randomUUID(),
              end,
              skipped: [],
              changes: [],
            });
          else save(row);
        }}
      >
        {!subscription && (
          <div className={styles.switch}>
            {["Расход", "Доход"].map((type, i) => (
              <button
                type="button"
                key={type}
                className={income === Boolean(i) ? styles.active : ""}
                onClick={() => setIncome(Boolean(i))}
              >
                {type}
              </button>
            ))}
          </div>
        )}
        <label>
          Название
          <input
            name="title"
            defaultValue={existing?.title}
            required
            pattern=".*\S.*"
            maxLength={70}
          />
        </label>
        <label>
          Сумма, ₽
          <input
            name="amount"
            defaultValue={
              editing
                ? -subscriptionAmount(editing.rule, editing.rows, today) / 100
                : undefined
            }
            type="number"
            step=".01"
            min=".01"
            max="999999999"
            required
          />
        </label>
        {!subscription && (
          <label>
            Категория
            <select name="category" key={String(income)}>
              {(income ? incomeCategories : expenseCategories).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Повторение
          <select
            value={interval}
            onChange={(event) =>
              setIntervalType(event.target.value as Interval | "")
            }
          >
            {!subscription && !planMonth && (
              <option value="">Не повторять</option>
            )}
            {Object.entries(intervals).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <div className={styles.dates}>
          <label>
            {subscription ? "Первое списание" : interval ? "Начало" : "Дата"}
            <input
              type="date"
              name="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              min="1900-01-01"
              max={interval ? "9999-12-31" : today}
              required
            />
          </label>
          {interval && (
            <label>
              Конец (необяз.)
              <input
                type="date"
                name="end"
                defaultValue={existing?.end}
                min={date}
                max="9999-12-31"
              />
            </label>
          )}
        </div>
        {editing ? (
          <small>
            Новая сумма действует с ближайшего списания до следующей смены
            тарифа. Подтверждённые расходы сохранятся. Пропуски и тарифы за
            пределами новых дат будут удалены.
          </small>
        ) : (
          interval && (
            <small>
              Операции появятся в плане. Баланс изменится только после
              подтверждения.
            </small>
          )
        )}
        {editing && (
          <button type="button" onClick={close}>
            Отмена
          </button>
        )}
        <button className="primary">
          {editing
            ? "Сохранить изменения"
            : subscription
              ? "Добавить подписку"
              : interval
                ? "Добавить в план"
                : "Добавить операцию"}
        </button>
      </form>
    </dialog>
  );
}
