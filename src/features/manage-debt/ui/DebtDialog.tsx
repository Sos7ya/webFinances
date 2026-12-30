import { useState, useEffect, useRef, type FormEvent } from "react";
import { X } from "lucide-react";
import {
  kinds,
  prepay,
  reducePayment,
  projectDebt,
  type Debt,
  type Projection,
} from "@/entities/debt";
import type { Transaction } from "@/entities/transaction";
import { iso } from "@/shared/lib/date";
import { money } from "@/shared/lib/money";
import styles from "./DebtDialog.module.css";

type Props = {
  action:
    | { type: "create" }
    | { type: "prepay" | "change"; projection: Projection };
  close: () => void;
  save: (debt: Debt, early?: Transaction) => void;
  record: (row: Transaction) => void;
  rows: Transaction[];
};
export function DebtDialog({ action, close, save, record, rows }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [full, setFull] = useState(false);
  const [principal, setPrincipal] = useState(0);
  const [reduce, setReduce] = useState(false);
  const today = iso(new Date());
  const [from, setFrom] = useState(
    action.type === "change" ? action.projection.pending[0].date : "",
  );
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const projection = action.type === "prepay" ? action.projection : null;
  const partial = projection && !full && principal !== projection.balance;
  const revised =
    partial && reduce ? reducePayment(projection, principal) : null;
  const previewRow = partial && prepay(projection, principal, today);
  const preview =
    previewRow && (!reduce || revised)
      ? projectDebt(revised || projection.debt, [previewRow, ...rows])
      : null;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const cents = (field: string) => Math.round(Number(data.get(field)) * 100);
    if (action.type === "prepay") {
      const row = prepay(
        action.projection,
        full ? action.projection.balance : cents("principal"),
        today,
        cents("interest"),
      );
      if (!row)
        return setError(
          "Проверьте сумму и подтвердите предыдущие платежи в плане.",
        );
      if (partial && reduce) {
        if (!revised || !preview || preview.problem)
          return setError(
            "Сохранить срок с такой суммой не получится. Уменьшите взнос или выберите сокращение срока.",
          );
        save(revised, row);
      } else if (action.projection.debt.reservations) {
        save(action.projection.debt, row);
      }
      record(row);
    } else {
      let debt: Debt;
      if (action.type === "create") {
        const original = cents("original");
        const opening = data.get("opening") ? cents("opening") : original;
        if (opening > original)
          return setError("Остаток не может превышать исходную сумму.");
        debt = {
          id: crypto.randomUUID(),
          title: String(data.get("title")).trim(),
          kind: data.get("kind") as Debt["kind"],
          original,
          opening,
          first: String(data.get("first")),
          payment: cents("payment"),
          rate: cents("rate"),
          changes: {},
        };
      } else {
        const source = action.projection.debt;
        debt = {
          ...source,
          changes: { ...source.changes, [from]: cents("payment") },
        };
      }
      const { problem } = projectDebt(debt, rows);
      if (problem) return setError(problem);
      save(debt);
    }
    close();
  }
  return (
    <dialog
      ref={ref}
      onCancel={close}
      className={styles.dialog}
      aria-labelledby="debt-heading"
    >
      <div className="between">
        <h2 id="debt-heading">
          {
            {
              create: "Новое обязательство",
              change: "Изменить платёж",
              prepay: "Досрочное погашение",
            }[action.type]
          }
        </h2>
        <button aria-label="Закрыть" onClick={close}>
          <X />
        </button>
      </div>
      <form onSubmit={submit} onInput={() => setError("")}>
        {action.type === "create" ? (
          <>
            <label>
              Вид обязательства
              <select name="kind">
                {kinds.map((kind) => (
                  <option key={kind}>{kind}</option>
                ))}
              </select>
            </label>
            <label>
              Название
              <input
                name="title"
                placeholder="Например, квартира"
                required
                maxLength={70}
                pattern=".*\S.*"
              />
            </label>
            <div className={styles.pair}>
              <label>
                Исходная сумма, ₽<Amount name="original" />
              </label>
              <label>
                Остаток долга, ₽
                <Amount name="opening" optional placeholder="Вся сумма" />
              </label>
            </div>
            <div className={styles.pair}>
              <label>
                Платёж в месяц, ₽<Amount name="payment" />
              </label>
              <label>
                Ставка, % годовых
                <input
                  name="rate"
                  type="number"
                  step=".01"
                  min="0"
                  max="999"
                  placeholder="0"
                />
              </label>
            </div>
            <label>
              Дата ближайшего платежа
              <input
                name="first"
                type="date"
                min={today}
                max="9899-12-31"
                required
                defaultValue={today}
              />
            </label>
            <small>
              Укажите остаток основного долга без будущих процентов. Добавление
              долга не меняет текущий баланс.
            </small>
          </>
        ) : action.type === "change" ? (
          <>
            <label>
              Начиная с платежа
              <select
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              >
                {action.projection.pending.map((item) => (
                  <option key={item.date} value={item.date}>
                    {item.date.split("-").reverse().join(".")}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Новый платёж, ₽<Amount name="payment" />
            </label>
            <small>
              Сумма изменится с выбранной даты до следующего изменения. Уже
              внесённые платежи сохранятся.
            </small>
          </>
        ) : (
          <>
            <small>
              {action.projection.debt.title} · Остаток{" "}
              {money(action.projection.balance, false)}
            </small>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={full}
                onChange={(event) => {
                  setFull(event.target.checked);
                  setPrincipal(0);
                }}
              />
              Погасить полностью
            </label>
            <label>
              В счёт основного долга, ₽
              {full ? (
                <input readOnly value={action.projection.balance / 100} />
              ) : (
                <Amount
                  name="principal"
                  onAmount={setPrincipal}
                  max={action.projection.balance / 100}
                />
              )}
            </label>
            <label>
              Дополнительно уплаченные проценты, ₽
              <Amount name="interest" optional placeholder="0" />
            </label>
            {partial && (
              <>
                <label>
                  Как пересчитать график
                  <select
                    value={reduce ? "payment" : "term"}
                    onChange={(event) =>
                      setReduce(event.target.value === "payment")
                    }
                  >
                    <option value="term">Сократить срок</option>
                    <option value="payment">Уменьшить платёж</option>
                  </select>
                </label>
                <small>
                  {reduce
                    ? "Сохраним дату последнего платежа и пересчитаем оставшиеся взносы."
                    : "Сохраним размер регулярного платежа. Последний взнос может стать меньше."}
                </small>
                {reduce &&
                  Object.keys(action.projection.debt.changes).some(
                    (date) => date >= action.projection.pending[0].date,
                  ) && (
                    <small>
                      Новый график заменит запланированные изменения платежей.
                    </small>
                  )}
                {preview?.pending.length ? (
                  <div className={styles.preview}>
                    <strong>
                      Ближайший платёж ·{" "}
                      {money(preview.pending[0].amount, false)}
                    </strong>
                    <small>
                      Осталось платежей · {preview.pending.length} · до{" "}
                      {preview.pending
                        .at(-1)!
                        .date.split("-")
                        .reverse()
                        .join(".")}
                    </small>
                  </div>
                ) : null}
              </>
            )}
            <small>
              Сумма и уплаченные проценты попадут в расходы за сегодня.
            </small>
          </>
        )}
        {action.type !== "prepay" && (
          <small>
            Ориентировочный график. Проценты за месяц начисляются на остаток по
            годовой ставке, делённой на 12. Комиссии и точное число дней не
            учитываются.
          </small>
        )}
        {error && (
          <div role="alert" className={styles.error}>
            {error}
          </div>
        )}
        <button type="submit" className="primary">
          {
            {
              create: "Добавить обязательство",
              change: "Сохранить",
              prepay: "Учесть погашение",
            }[action.type]
          }
        </button>
      </form>
    </dialog>
  );
}

function Amount({
  name,
  optional,
  placeholder,
  onAmount,
  max = 999999999,
}: {
  name: string;
  optional?: boolean;
  placeholder?: string;
  onAmount?: (value: number) => void;
  max?: number;
}) {
  return (
    <input
      name={name}
      onChange={(event) =>
        onAmount?.(Math.round(event.target.valueAsNumber * 100))
      }
      type="number"
      required={!optional}
      min={name === "interest" ? 0 : 0.01}
      max={max}
      step=".01"
      placeholder={placeholder}
    />
  );
}
