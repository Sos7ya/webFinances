import { useEffect, useRef, useState } from "react";
import { Trash2, X } from "lucide-react";
import type {
  StoredTransaction,
  TransactionFields,
} from "@/entities/transaction";
import { iso } from "@/shared/lib/date";
import { money } from "@/shared/lib/money";
import { OperationFields } from "./OperationFields";
import styles from "./AddTransaction.module.css";

type Props = {
  row: StoredTransaction;
  hidden: boolean;
  close: () => void;
  update: (fields: TransactionFields) => string;
  remove: () => string;
};

export function EditTransactionDialog({
  row,
  hidden,
  close,
  update,
  remove,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [income, setIncome] = useState(row.amount > 0);
  const [masked, setMasked] = useState(hidden);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const cancel = useRef<HTMLButtonElement>(null);
  const trash = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    if (confirming) cancel.current?.focus();
  }, [confirming]);
  function finish(message: string) {
    if (message) setError(message);
    else close();
  }
  function back() {
    setConfirming(false);
    setError("");
    requestAnimationFrame(() => trash.current?.focus());
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="edit-heading"
      onCancel={(event) => {
        if (confirming) {
          event.preventDefault();
          back();
        } else close();
      }}
    >
      <div className="between">
        <h2 id="edit-heading">
          {confirming ? "Удалить операцию?" : "Изменить операцию"}
        </h2>
        <button aria-label="Закрыть" onClick={close}>
          <X />
        </button>
      </div>
      {confirming && (
        <div className={styles.confirmation}>
          <strong>{row.title}</strong>
          <small>
            {row.date.split("-").reverse().join(".")} ·{" "}
            {money(row.amount, masked)}
          </small>
          <p>Операция исчезнет из истории. Баланс и отчёты пересчитаются.</p>
          <div className={styles.buttons}>
            <button ref={cancel} onClick={back}>
              Отмена
            </button>
            <button className={styles.danger} onClick={() => finish(remove())}>
              Удалить
            </button>
          </div>
        </div>
      )}
      <div hidden={confirming}>
        {masked ? (
          <div className={styles.confirmation}>
            <p>
              Суммы скрыты. Для редактирования покажите сумму этой операции.
            </p>
            <button className="primary" onClick={() => setMasked(false)}>
              Показать сумму
            </button>
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              finish(
                update({
                  title: String(data.get("title")).trim(),
                  amount:
                    Math.round(Number(data.get("amount")) * 100) *
                    (income ? 1 : -1),
                  category: data.get(
                    "category",
                  ) as TransactionFields["category"],
                  date: String(data.get("date")),
                }),
              );
            }}
          >
            <OperationFields
              income={income}
              setIncome={setIncome}
              title={row.title}
              amount={row.amount}
              category={row.category}
            />
            <label>
              Дата
              <input
                type="date"
                name="date"
                defaultValue={row.date}
                min="1900-01-01"
                max={iso(new Date())}
                required
              />
            </label>
            <div className={styles.buttons}>
              <button type="button" onClick={close}>
                Отмена
              </button>
              <button className="primary">Сохранить изменения</button>
            </div>
          </form>
        )}
        <button
          className={styles.delete}
          ref={trash}
          onClick={() => {
            setError("");
            setConfirming(true);
          }}
        >
          <Trash2 />
          Удалить операцию
        </button>
      </div>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </dialog>
  );
}
