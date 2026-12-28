import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { moveSavings, saved, type Goal } from "@/entities/goal";
import { iso } from "@/shared/lib/date";
import { money, parseBalance } from "@/shared/lib/money";
import styles from "./GoalDialog.module.css";

export type GoalAction =
  | { type: "create" }
  | { type: "edit" | "deposit" | "release"; goal: Goal };
const titles = {
  create: "Новая цель",
  edit: "Изменить цель",
  deposit: "Пополнить цель",
  release: "Вернуть из накоплений",
};

type Props = {
  action: GoalAction;
  available: number;
  hidden: boolean;
  save: (goal: Goal) => void;
  close: () => void;
};

export function GoalDialog({ action, available, hidden, save, close }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const today = iso(new Date());
  const goal = action.type === "create" ? null : action.goal;
  const total = goal ? saved(goal) : 0;
  const release = action.type === "release";
  const limit = release
    ? total
    : Math.max(0, Math.min(available, goal ? goal.target - total : available));
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = parseBalance(String(data.get("amount") ?? ""));
    if (amount === null || amount < 0)
      return setError("Укажите сумму в рублях, например 1 500,50.");
    try {
      if (action.type === "create" || action.type === "edit") {
        const title = String(data.get("title")).trim();
        const target = parseBalance(String(data.get("target")));
        const deadline = String(data.get("deadline") || "") || undefined;
        if (!title) return setError("Введите название цели.");
        if (!target || target < 0)
          return setError("Укажите положительную сумму до 999 999 999,99 ₽.");
        if (target < total)
          return setError(
            "Сумма цели меньше накоплений. Сначала верните часть денег.",
          );
        const next: Goal = {
          id: goal?.id ?? crypto.randomUUID(),
          title,
          target,
          deadline,
          entries: goal?.entries ?? [],
        };
        save(amount ? moveSavings(next, amount, today, available) : next);
      } else {
        save(
          moveSavings(
            action.goal,
            release ? -amount : amount,
            today,
            available,
          ),
        );
      }
      close();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Не удалось сохранить цель.",
      );
    }
  }
  return (
    <dialog
      ref={ref}
      onCancel={close}
      className={styles.dialog}
      aria-labelledby="goal-title"
    >
      <div className="between">
        <h2 id="goal-title">{titles[action.type]}</h2>
        <button aria-label="Закрыть" onClick={close}>
          <X />
        </button>
      </div>
      <form onSubmit={submit} onInput={() => setError("")}>
        {action.type === "create" || action.type === "edit" ? (
          <>
            <label>
              Название
              <input
                name="title"
                defaultValue={goal?.title}
                maxLength={70}
                placeholder="Например, отпуск"
                required
              />
            </label>
            <label>
              Сумма цели, ₽
              <input
                name="target"
                inputMode="decimal"
                defaultValue={
                  goal ? (goal.target / 100).toString().replace(".", ",") : ""
                }
                placeholder="100 000"
                required
              />
            </label>
            <label>
              Срок (необязательно)
              <input
                name="deadline"
                type="date"
                min={
                  goal?.deadline && goal.deadline < today
                    ? goal.deadline
                    : today
                }
                max="9999-12-31"
                defaultValue={goal?.deadline}
              />
            </label>
            {!goal && (
              <label>
                Отложить сейчас, ₽
                <input name="amount" inputMode="decimal" placeholder="0,00" />
                <small>
                  Доступно {money(limit, hidden)} из текущего баланса.
                </small>
              </label>
            )}
          </>
        ) : (
          <>
            <div className={styles.info}>
              {action.goal.title}
              <small>
                {release ? "Можно вернуть" : "Можно отложить"}{" "}
                {money(limit, hidden)}
              </small>
            </div>
            <label>
              Сумма, ₽
              <input
                name="amount"
                inputMode="decimal"
                required
                placeholder="0,00"
              />
            </label>
            <small>
              {release
                ? "Деньги снова станут доступны. Если вы их потратили, добавьте расход отдельно."
                : "Сумма останется в общем балансе. Пополнение цели не учитывается как расход."}
            </small>
          </>
        )}
        {error && (
          <div role="alert" className={styles.error}>
            {error}
          </div>
        )}
        <button type="submit" className="primary">
          {
            {
              create: "Создать цель",
              edit: "Сохранить",
              deposit: "Отложить",
              release: "Вернуть",
            }[action.type]
          }
        </button>
      </form>
    </dialog>
  );
}
