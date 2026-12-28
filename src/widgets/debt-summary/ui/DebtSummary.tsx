import { ArrowRight } from "lucide-react";
import type { Projection } from "@/entities/debt";
import { money } from "@/shared/lib/money";
import styles from "./DebtSummary.module.css";

export function DebtSummary({
  projections,
  hidden,
  open,
}: {
  projections: Projection[];
  hidden: boolean;
  open?: () => void;
}) {
  const total = projections.reduce((sum, p) => sum + p.balance, 0);
  const upcoming = projections
    .flatMap((p) => p.pending.slice(0, 1))
    .sort((a, b) => a.date.localeCompare(b.date));
  const next = upcoming[0];
  const due = upcoming.filter((item) => item.date === next?.date);
  const amount = due.reduce((sum, item) => sum + item.amount, 0);
  const finish = projections
    .flatMap((p) => p.pending.slice(-1).map((item) => item.date))
    .sort()
    .at(-1);
  if (!projections.length || (!total && open)) return null;
  return (
    <section className={styles.summary}>
      <div>
        <small>Осталось погасить</small>
        <strong>{money(total, hidden)}</strong>
      </div>
      <div>
        <small>
          {due.length > 1 ? "Ближайшие платежи" : "Ближайший платёж"}
        </small>
        <strong>
          {next
            ? money(amount, hidden) +
              " · " +
              next.date.split("-").reverse().join(".")
            : "—"}
        </strong>
      </div>
      <div>
        <small>Погашение по графику</small>
        <strong>
          {finish ? finish.split("-").reverse().join(".") : "Всё погашено"}
        </strong>
      </div>
      {open && (
        <button onClick={open}>
          Обязательства <ArrowRight />
        </button>
      )}
    </section>
  );
}
