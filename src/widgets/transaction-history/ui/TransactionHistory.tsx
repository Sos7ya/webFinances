import styles from "./TransactionHistory.module.css";
import { ArrowRight, Search, Pencil } from "lucide-react";
import {
  categories,
  icons,
  type StoredTransaction,
  isManual,
} from "@/entities/transaction";
import { money } from "@/shared/lib/money";
import { dayLabel } from "@/shared/lib/date";

type Props = {
  transactions: StoredTransaction[];
  onEdit: (row: StoredTransaction) => void;
  hidden: boolean;
} & (
  | { onViewAll: () => void }
  | { query: string; onSearch: (value: string) => void }
);

export function TransactionHistory(props: Props) {
  const { transactions, hidden } = props;
  const query = "query" in props ? props.query.trim().toLowerCase() : "";
  const visible = transactions.filter((row) =>
    (row.title + " " + row.category).toLowerCase().includes(query),
  );
  return (
    <section className={styles.history}>
      {"onViewAll" in props ? (
        <div className="between">
          <h2>Последние операции</h2>
          <button className={styles.link} onClick={props.onViewAll}>
            Все операции <ArrowRight />
          </button>
        </div>
      ) : (
        <label className={styles.search}>
          <Search />
          <input
            placeholder="Поиск по названию или категории"
            value={props.query}
            onChange={(e) => props.onSearch(e.target.value)}
          />
        </label>
      )}
      {visible.map((row) => {
        const { id, title, category, date, amount } = row;
        const [Default, color] = categories[category];
        const Icon = Object.hasOwn(icons, title) ? icons[title] : Default;
        return (
          <div key={id} className={styles.row}>
            <span className={styles.icon} style={{ color }}>
              <Icon />
            </span>
            <div className={styles.name}>
              {title}
              <small>{category}</small>
            </div>
            <time dateTime={date}>{dayLabel(date)}</time>
            <b className={amount > 0 ? styles.positive : ""}>
              {hidden ? "" : amount > 0 ? "+" : "−"}
              {money(Math.abs(amount), hidden)}
            </b>
            <div className={styles.action}>
              {isManual(row) && (
                <button
                  title="Изменить или удалить операцию"
                  aria-label={
                    "Изменить операцию " +
                    title +
                    " от " +
                    date.split("-").reverse().join(".")
                  }
                  onClick={() => props.onEdit(row)}
                >
                  <Pencil />
                </button>
              )}
            </div>
          </div>
        );
      })}
      {!visible.length && (
        <p>{query ? "Ничего не найдено" : "В этом месяце пока нет операций"}</p>
      )}
    </section>
  );
}
