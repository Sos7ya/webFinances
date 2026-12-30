import {
  expenseCategories,
  incomeCategories,
  type Transaction,
} from "@/entities/transaction";
import styles from "./AddTransaction.module.css";

type Props = {
  subscription?: boolean;
  income: boolean;
  setIncome: (value: boolean) => void;
  title?: string;
  amount?: number;
  category?: Transaction["category"];
};

export function OperationFields({
  subscription,
  income,
  setIncome,
  title,
  amount,
  category,
}: Props) {
  return (
    <>
      {!subscription && (
        <div className={styles.switch}>
          {["Расход", "Доход"].map((type, i) => (
            <button
              type="button"
              key={type}
              aria-pressed={income === Boolean(i)}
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
          defaultValue={title}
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
            amount === undefined ? undefined : Math.abs(amount) / 100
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
          <select name="category" key={String(income)} defaultValue={category}>
            {(income ? incomeCategories : expenseCategories).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
