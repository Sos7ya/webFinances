import { Waves, Spark } from "./Charts";
import styles from "./FinancialSummary.module.css";
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, Wallet } from "lucide-react";
import type { Report } from "@/entities/transaction";
import { money } from "@/shared/lib/money";

type Props = { report: Report; hidden: boolean; onToggle: () => void };

export function FinancialSummary({ report, hidden, onToggle }: Props) {
  const { balance, income, expenses } = report;
  return (
    <div className={styles.cards}>
      <section className={styles.balance}>
        <div className={styles.label}>
          <span>
            <Wallet />
          </span>
          Текущий баланс
          <button
            aria-label={hidden ? "Показать суммы" : "Скрыть суммы"}
            onClick={onToggle}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <strong>{money(balance, hidden)}</strong>
        <Waves />
      </section>
      {[income, expenses].map((values, i) => {
        const amount = values[values.length - 1];
        return (
          <section key={i} className={i ? styles.expense : styles.income}>
            <div className={styles.label}>
              <span>{i ? <ArrowUpRight /> : <ArrowDownLeft />}</span>
              {i ? "Расходы" : "Доходы"} за месяц
            </div>
            <strong>{money(amount, hidden)}</strong>
            {amount > 0 && <Spark income={!i} values={values} />}
          </section>
        );
      })}
    </div>
  );
}
