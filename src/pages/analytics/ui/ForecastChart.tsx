import type { ForecastDay } from "@/features/forecast";
import { money } from "@/shared/lib/money";
import styles from "./BalanceForecast.module.css";

export function ForecastChart({
  days,
  index,
  select,
  hidden,
}: {
  days: ForecastDay[];
  index: number;
  select: (i: number) => void;
  hidden: boolean;
}) {
  const top = Math.max(...days.map((d) => d.balance));
  const bottom = Math.min(...days.map((d) => d.available));
  const span = top - bottom || Math.max(100, Math.abs(top) * 0.1);
  const max = top + span * 0.1,
    min = bottom - span * 0.1;
  const x = (i: number) => (100 * i) / (days.length - 1);
  const y = (value: number) => (100 * (max - value)) / (max - min);
  const distinct = days.some((d) => d.available !== d.balance);
  function line(key: "balance" | "available") {
    return days
      .map((d, i) =>
        i === 0 ? "M0 " + y(d[key]) : "H" + x(i) + " V" + y(d[key]),
      )
      .join(" ");
  }
  return (
    <>
      <div className={styles.legend}>
        <span>Баланс</span>
        {distinct && <span>Свободно</span>}
      </div>
      <div className={styles.plot}>
        <b
          className={styles.date}
          style={{
            left: x(index) + "%",
            transform: "translateX(-" + x(index) + "%)",
          }}
        >
          {days[index].date.split("-").reverse().join(".")}
        </b>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden
        >
          {[0, 25, 50, 75, 100].map((level) => (
            <path
              key={level}
              d={"M0 " + level + " H100"}
              stroke="var(--line)"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {min < 0 && max > 0 && (
            <path
              d={"M0 " + y(0) + " H100"}
              stroke="var(--expense)"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <path
            d={line("balance")}
            stroke="var(--accent)"
            vectorEffect="non-scaling-stroke"
          />
          {distinct && (
            <path
              d={line("available")}
              stroke="var(--warning)"
              strokeDasharray="6 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        <div className={styles.marker} style={{ left: x(index) + "%" }}>
          <i style={{ top: y(days[index].balance) + "%" }} />
          {distinct && <i style={{ top: y(days[index].available) + "%" }} />}
        </div>
        <input
          type="range"
          min={0}
          max={days.length - 1}
          value={index}
          aria-label="День прогноза"
          aria-valuetext={days[index].date.split("-").reverse().join(".")}
          onChange={(e) => select(e.target.valueAsNumber)}
        />
        <small>{money(top, hidden)}</small>
        {bottom !== top && (
          <small className={styles.bottom}>{money(bottom, hidden)}</small>
        )}
      </div>
      <div className="between">
        {[0, 1 / 3, 2 / 3, 1].map((f) => (
          <small key={f}>
            {days[Math.round(f * (days.length - 1))].date
              .slice(5)
              .split("-")
              .reverse()
              .join(".")}
          </small>
        ))}
      </div>
    </>
  );
}
