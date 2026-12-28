import { useEffect, useRef, useState } from "react";
import { CalendarDays, Check, Pencil, Trash2, Repeat2 } from "lucide-react";
import {
  amountAt,
  changeAmount,
  intervals,
  occurrences,
  confirmOccurrence,
  type Transaction,
  type Occurrence,
  type Schedule,
} from "@/entities/transaction";
import { money } from "@/shared/lib/money";
import { iso, dayLabel } from "@/shared/lib/date";
import styles from "./PlanPage.module.css";

type Props = {
  installments: Occurrence[];
  month: string;
  hidden: boolean;
  rules: Schedule[];
  rows: Transaction[];
  saveRule: (rule: Schedule) => void;
  removeRule: (id: string) => void;
  onConfirm: (transaction: Transaction) => void;
};
const fullDate = (date: string) => date.split("-").reverse().join(".");

export function PlanPage({
  month,
  installments,
  hidden,
  rules,
  rows,
  saveRule,
  removeRule,
  onConfirm,
}: Props) {
  const [editing, setEditing] = useState<Schedule | null>(null);
  const today = iso(new Date());
  const items = occurrences(rules, rows, month, installments);
  const pending = items.filter((item) => item.status === "pending");
  const incoming = pending.reduce(
    (sum, item) => sum + Math.max(0, item.amount),
    0,
  );
  const outgoing = pending.reduce(
    (sum, item) => sum - Math.min(0, item.amount),
    0,
  );
  return (
    <div className={styles.layout}>
      <section>
        <h2>Расписание на месяц</h2>
        <div className={styles.totals}>
          <div>
            <small>Осталось получить</small>
            <strong>{money(incoming, hidden)}</strong>
          </div>
          <div>
            <small>Осталось оплатить</small>
            <strong>{money(outgoing, hidden)}</strong>
          </div>
        </div>
        {!items.length && (
          <div className={styles.empty}>
            <CalendarDays />
            На этот месяц нет запланированных операций.
          </div>
        )}
        {items.map((item) => {
          const { date, amount, status, scheduleId } = item;
          const rule = rules.find((rule) => rule.id === scheduleId);
          const skipped = status === "skipped";
          return (
            <div className={styles.item} key={scheduleId + date}>
              <div className={styles.info}>
                {item.title}
                <small>
                  {dayLabel(date)} · {item.category}
                </small>
              </div>
              <b className={amount > 0 ? styles.income : undefined}>
                {!hidden && amount > 0 ? "+" : ""}
                {money(amount, hidden)}
              </b>
              <div className={styles.actions}>
                {status === "done" ? (
                  <span>
                    <Check />
                    Учтено
                  </span>
                ) : (
                  <>
                    {skipped ? (
                      <small>Пропущено</small>
                    ) : item.blocked && date <= today ? (
                      <small>Сначала предыдущий платёж</small>
                    ) : date <= today ? (
                      <button
                        className={styles.confirm}
                        onClick={() => {
                          const row = confirmOccurrence(
                            item,
                            rows,
                            iso(new Date()),
                          );
                          if (row) onConfirm(row);
                        }}
                      >
                        Подтвердить
                      </button>
                    ) : (
                      <small>Запланировано</small>
                    )}
                    {rule && (
                      <button
                        onClick={() =>
                          saveRule({
                            ...rule,
                            skipped: skipped
                              ? rule.skipped.filter((d) => d !== date)
                              : [...rule.skipped, date],
                          })
                        }
                      >
                        {skipped ? "Вернуть" : "Пропустить"}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
        <small className={styles.note}>
          Подтвердить операцию можно с назначенной даты. Она попадёт в историю
          за этот день и изменит баланс.
        </small>
      </section>
      <section>
        <h2>Регулярные операции</h2>
        {!rules.length && (
          <div className={styles.empty}>
            <Repeat2 />
            Нажмите «Добавить в план», чтобы настроить повторение дохода или
            расхода.
          </div>
        )}
        {rules.map((rule) => (
          <div className={styles.rule} key={rule.id}>
            <div className={styles.info}>
              {rule.title}
              <small>
                {intervals[rule.interval]} с {fullDate(rule.date)}
                {rule.end && " по " + fullDate(rule.end)}
              </small>
              <small>
                {money(rule.amount, hidden)} · {rule.category}
              </small>
              {rule.changes
                .slice()
                .reverse()
                .map((change) => (
                  <small key={change.from}>
                    С {fullDate(change.from)} — {money(change.amount, hidden)}
                  </small>
                ))}
            </div>
            <button
              aria-label={"Изменить сумму " + rule.title}
              title="Изменить сумму"
              onClick={() => setEditing(rule)}
            >
              <Pencil />
            </button>
            <button
              aria-label={"Удалить расписание " + rule.title}
              title="Удалить расписание"
              onClick={() => {
                if (
                  window.confirm(
                    "Удалить расписание «" +
                      rule.title +
                      "»? Подтверждённые операции останутся в истории.",
                  )
                )
                  removeRule(rule.id);
              }}
            >
              <Trash2 />
            </button>
          </div>
        ))}
      </section>
      {editing && (
        <AmountDialog
          rule={editing}
          close={() => setEditing(null)}
          save={saveRule}
        />
      )}
    </div>
  );
}

function AmountDialog({
  rule,
  close,
  save,
}: {
  rule: Schedule;
  close: () => void;
  save: Props["saveRule"];
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const today = iso(new Date());
  const initial =
    today < rule.date
      ? rule.date
      : rule.end && today > rule.end
        ? rule.end
        : today;
  const [from, setFrom] = useState(initial);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <h2>Изменить сумму</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const amount =
            Math.round(
              Number(new FormData(event.currentTarget).get("amount")) * 100,
            ) * Math.sign(rule.amount);
          save(changeAmount(rule, from, amount));
          close();
        }}
      >
        <label>
          Действует с
          <input
            type="date"
            required
            min={rule.date}
            max={rule.end}
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>
        <label>
          Новая сумма, ₽
          <input
            key={from}
            name="amount"
            type="number"
            step=".01"
            min=".01"
            max="999999999"
            required
            defaultValue={Math.abs(amountAt(rule, from)) / 100}
          />
        </label>
        <small>
          Новая сумма действует до следующего изменения. Подтверждённые операции
          сохранят свои суммы.
        </small>
        <button className="primary">Сохранить</button>
        <button type="button" onClick={close}>
          Отмена
        </button>
      </form>
    </dialog>
  );
}
