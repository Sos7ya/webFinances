import styles from "./ExpenseBreakdown.module.css";
import { categories, type Report } from "@/entities/transaction";
import { money } from "@/shared/lib/money";

type Props = { report: Report; hidden: boolean; expanded?: boolean };

export function ExpenseBreakdown({ report, hidden, expanded }: Props) {
  const { groups } = report;
  const expenses = report.expenses[report.expenses.length - 1];
  let offset = 0;
  return (
    <section
      className={
        expanded ? `${styles.breakdown} ${styles.expanded}` : styles.breakdown
      }
    >
      <h2>Расходы по категориям</h2>
      <div className={styles.chart}>
        <svg viewBox="0 0 200 200" aria-hidden>
          {!expenses && (
            <circle cx="100" cy="100" r="87" stroke="var(--track)" />
          )}
          {groups.map(({ name, value }) => {
            const part = (value / expenses) * 100;
            const start = offset;
            offset += part;
            const length =
              groups.length === 1 ? 100 : part - Math.min(0.55, part * 0.15);
            return (
              <circle
                key={name}
                cx="100"
                cy="100"
                r="87"
                pathLength="100"
                stroke={categories[name][1]}
                strokeDasharray={length + " " + (100 - length)}
                strokeDashoffset={-start}
              />
            );
          })}
        </svg>
        <small>Всего</small>
        <b>{money(expenses, hidden)}</b>
      </div>
      <div className={styles.legend}>
        {groups.map(({ name, value }) => (
          <div key={name}>
            <i style={{ background: categories[name][1] }} />
            {name}
            <small>{Math.round((value / expenses) * 100)}%</small>
            <b>{money(value, hidden)}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
