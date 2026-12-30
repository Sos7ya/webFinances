import { ArrowRight, ChartSpline } from "lucide-react";
import type { Forecast } from "@/features/forecast";
import { money } from "@/shared/lib/money";
import styles from "./ForecastSummary.module.css";

export function ForecastSummary({
  forecast,
  hidden,
  open,
}: {
  forecast: Forecast;
  hidden: boolean;
  open: () => void;
}) {
  const { last, firstGap, firstShortfall } = forecast;
  const risk = firstGap ?? firstShortfall;
  return (
    <section className={styles.summary}>
      <div className={styles.title}>
        <ChartSpline />
        Прогноз на 30 дней
      </div>
      <div>
        <small>Баланс на {last.date.split("-").reverse().join(".")}</small>
        <strong>{money(last.balance, hidden)}</strong>
      </div>
      <div>
        <small>Свободно к этой дате</small>
        <strong>{money(last.available, hidden)}</strong>
      </div>
      <button onClick={open}>
        По дням <ArrowRight />
      </button>
      {risk && (
        <small className={styles.alert}>
          {firstGap
            ? "Баланс станет отрицательным"
            : "Не хватит денег на резервы"}{" "}
          · {risk.date.split("-").reverse().join(".")}
        </small>
      )}
    </section>
  );
}
