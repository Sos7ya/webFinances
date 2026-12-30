import { ArrowRight, PiggyBank } from "lucide-react";
import { money } from "@/shared/lib/money";
import styles from "./SavingsSummary.module.css";

export function SavingsSummary({
  reserved,
  paymentReserve = 0,
  available,
  hidden,
  open,
}: {
  paymentReserve?: number;
  reserved: number;
  available: number;
  hidden: boolean;
  open?: () => void;
}) {
  return (
    <section className={styles.summary}>
      <div className={styles.row}>
        <span>
          <PiggyBank />
        </span>
        <div>
          <small>Отложено на цели</small>
          <strong>{money(reserved, hidden)}</strong>
        </div>
        {paymentReserve > 0 && (
          <div>
            <small>На платежи</small>
            <strong>{money(paymentReserve, hidden)}</strong>
          </div>
        )}
        <div>
          <small>
            {available < 0 ? "Не хватает до резерва" : "Свободно сейчас"}
          </small>
          <strong className={available < 0 ? styles.warning : undefined}>
            {money(Math.abs(available), hidden)}
          </strong>
        </div>
        {open && (
          <button onClick={open}>
            Цели <ArrowRight />
          </button>
        )}
      </div>
      {available < 0 && reserved + paymentReserve > 0 && (
        <small className={styles.warning}>
          Баланс меньше отложенной суммы. Снимите часть резервов или пополните
          баланс.
        </small>
      )}
    </section>
  );
}
