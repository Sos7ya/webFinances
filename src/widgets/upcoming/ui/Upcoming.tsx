import { ArrowRight } from "lucide-react";
import {
  occurrences,
  shiftMonth,
  type Transaction,
  type Schedule,
  type Occurrence,
} from "@/entities/transaction";
import { iso, dayLabel } from "@/shared/lib/date";
import { money } from "@/shared/lib/money";
import styles from "./Upcoming.module.css";

export function Upcoming({
  installments,
  rules,
  rows,
  hidden,
  open,
}: {
  installments: Occurrence[];
  rules: Schedule[];
  rows: Transaction[];
  hidden: boolean;
  open: (month: string) => void;
}) {
  const today = iso(new Date());
  const current = today.slice(0, 7);
  const upcoming: Occurrence[] = [];
  for (let i = 0; i <= 12 && upcoming.length < 3; i++) {
    const month = shiftMonth(current, i);
    upcoming.push(
      ...occurrences(rules, rows, month, installments).filter(
        (item) => item.status === "pending" && item.date >= today,
      ),
    );
  }
  if (!upcoming.length) return null;
  return (
    <section className={styles.upcoming}>
      <div className="between">
        <h2>Ближайшие операции</h2>
        <button onClick={() => open(upcoming[0].date.slice(0, 7))}>
          В план <ArrowRight />
        </button>
      </div>
      <div className={styles.list}>
        {upcoming.slice(0, 3).map((item) => (
          <button
            key={item.scheduleId + item.date}
            onClick={() => open(item.date.slice(0, 7))}
          >
            <span>
              {item.title}
              <small>
                {dayLabel(item.date)}
                {item.reserved && " · Зарезервирован"}
              </small>
            </span>
            <b className={item.amount > 0 ? styles.income : undefined}>
              {!hidden && item.amount > 0 ? "+" : ""}
              {money(item.amount, hidden)}
            </b>
          </button>
        ))}
      </div>
    </section>
  );
}
