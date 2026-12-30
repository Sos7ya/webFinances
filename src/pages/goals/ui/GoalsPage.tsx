import { useState } from "react";
import {
  Plus,
  Target,
  Pencil,
  Trash2,
  Check,
  CalendarDays,
} from "lucide-react";
import { goalProgress, type Goal } from "@/entities/goal";
import { GoalDialog, type GoalAction } from "@/features/manage-goal";
import { SavingsSummary } from "@/widgets/savings-summary";
import { iso } from "@/shared/lib/date";
import { money } from "@/shared/lib/money";
import styles from "./GoalsPage.module.css";

type Props = {
  goals: Goal[];
  available: number;
  paymentReserve: number;
  reserved: number;
  hidden: boolean;
  save: (goal: Goal) => void;
  remove: (id: string) => void;
};
const format = (date: string) => date.split("-").reverse().join(".");

export function GoalsPage({
  goals,
  available,
  reserved,
  paymentReserve,
  hidden,
  save,
  remove,
}: Props) {
  const [action, setAction] = useState<GoalAction | null>(null);
  const today = iso(new Date());
  return (
    <>
      <div className="toolbar">
        <h1>Цели</h1>
        <button
          className="primary"
          onClick={() => setAction({ type: "create" })}
        >
          <Plus />
          Новая цель
        </button>
      </div>
      <SavingsSummary
        reserved={reserved}
        paymentReserve={paymentReserve}
        available={available}
        hidden={hidden}
      />
      {!goals.length && (
        <section className={styles.empty}>
          <span>
            <Target />
          </span>
          <h2>На что хотите накопить?</h2>
          <p>
            Создайте цель для отпуска, покупки или финансовой подушки.
            Отложенные деньги остаются в общем балансе.
          </p>
        </section>
      )}
      <div className={styles.grid}>
        {goals.map((goal) => {
          const { total, remaining, percent, overdue, due } = goalProgress(
            goal,
            today,
          );
          const done = remaining === 0;
          return (
            <section key={goal.id} className={styles.card}>
              <div className={styles.heading}>
                <span className={done ? styles.done : undefined}>
                  {done ? <Check /> : <Target />}
                </span>
                <div>
                  <h2>{goal.title}</h2>
                  <small className={overdue ? styles.overdue : undefined}>
                    {done
                      ? "Цель достигнута"
                      : goal.deadline
                        ? (overdue ? "Срок прошёл · " : "До ") +
                          format(goal.deadline)
                        : "Без срока"}
                  </small>
                </div>
                <button
                  aria-label={"Изменить " + goal.title}
                  title="Изменить"
                  onClick={() => setAction({ type: "edit", goal })}
                >
                  <Pencil />
                </button>
                <button
                  aria-label={"Удалить " + goal.title}
                  title="Удалить"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Удалить цель «" +
                          goal.title +
                          "» и историю взносов? Накопления станут доступны, общий баланс не изменится.",
                      )
                    )
                      remove(goal.id);
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              <div className={styles.numbers}>
                <strong>{money(total, hidden)}</strong>
                <small>из {money(goal.target, hidden)}</small>
                <b>{percent}%</b>
              </div>
              <progress
                value={total}
                max={goal.target}
                aria-label={"Прогресс цели " + goal.title}
              />
              <div className={styles.hint}>
                {done ? (
                  <>
                    <Check />
                    Вся сумма собрана
                  </>
                ) : due !== null ? (
                  <>
                    <CalendarDays />
                    {due === 0
                      ? "План на этот месяц выполнен"
                      : "Ещё в этом месяце · " + money(due, hidden)}
                  </>
                ) : (
                  <>Осталось накопить {money(remaining, hidden)}</>
                )}
              </div>
              <div className={styles.buttons}>
                <button
                  disabled={!total}
                  onClick={() => setAction({ type: "release", goal })}
                >
                  Вернуть
                </button>
                {!done && (
                  <button
                    className="primary"
                    disabled={available <= 0}
                    onClick={() => setAction({ type: "deposit", goal })}
                  >
                    Пополнить
                  </button>
                )}
              </div>
              {goal.entries.length > 0 && (
                <details>
                  <summary>История накоплений</summary>
                  <div className={styles.entries}>
                    {goal.entries
                      .slice()
                      .reverse()
                      .map(({ date, amount }, i) => (
                        <div className="between" key={i}>
                          <time dateTime={date}>{format(date)}</time>
                          <span>{amount > 0 ? "Взнос" : "Возврат"}</span>
                          <b>
                            {!hidden && amount > 0 ? "+" : ""}
                            {money(amount, hidden)}
                          </b>
                        </div>
                      ))}
                  </div>
                </details>
              )}
            </section>
          );
        })}
      </div>
      {action && (
        <GoalDialog
          action={action}
          available={available}
          hidden={hidden}
          save={save}
          close={() => setAction(null)}
        />
      )}
    </>
  );
}
