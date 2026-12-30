import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import type { Occurrence } from "@/entities/transaction";
import styles from "./ReservePayment.module.css";

export type ReservationControls = {
  available: number;
  toggle: (item: Occurrence) => void;
};
export function ReservePayment({
  item,
  controls,
}: {
  item: Occurrence;
  controls: ReservationControls;
}) {
  if (
    item.status !== "pending" ||
    (!item.debtId && item.category !== "Подписки")
  )
    return null;
  const insufficient = !item.reserved && controls.available < -item.amount;
  return (
    <div className={styles.control}>
      <button
        type="button"
        aria-pressed={!!item.reserved}
        disabled={insufficient}
        title={item.reserved ? "Снять резерв" : "Зарезервировать платёж"}
        onClick={() => controls.toggle(item)}
      >
        {item.reserved ? <LockKeyhole /> : <LockKeyholeOpen />}
        {item.reserved ? "Зарезервирован" : "Зарезервировать"}
      </button>
      {insufficient && <small>Недостаточно свободных денег</small>}
    </div>
  );
}
