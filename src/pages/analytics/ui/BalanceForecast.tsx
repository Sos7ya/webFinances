import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import type { Forecast } from "@/features/forecast";
import { money } from "@/shared/lib/money";
import { ForecastChart } from "./ForecastChart";
import styles from "./BalanceForecast.module.css";

const label = (date: string) => date.split("-").reverse().join(".");

type Props = {
  forecast: Forecast;
  hidden: boolean;
  selection: string;
  setSelection: (date: string) => void;
  openPlan: (month: string) => void;
};

export function BalanceForecast({
  forecast,
  hidden,
  openPlan,
  selection,
  setSelection,
}: Props) {
  const { timeline, last, minimum, firstGap, firstShortfall } = forecast;
  const index =
    selection > last.date
      ? timeline.length - 1
      : Math.max(
          0,
          timeline.findIndex((d) => d.date === selection),
        );
  const day = timeline[index];
  const select = (i: number) => setSelection(timeline[i].date);
  const amount = (value: number) => money(value, hidden);
  return (
    <>
      <section>
        <div className={styles.stats}>
          <button onClick={() => setSelection(last.date)}>
            <small>Баланс на {label(last.date)}</small>
            {amount(last.balance)}
          </button>
          <button onClick={() => setSelection(last.date)}>
            <small>Свободно на {label(last.date)}</small>
            {amount(last.available)}
          </button>
          <button onClick={() => setSelection(minimum.date)}>
            <small>Минимум свободных денег · {label(minimum.date)}</small>
            {amount(minimum.available)}
          </button>
        </div>
        {firstShortfall && firstShortfall !== firstGap && (
          <button
            className={styles.alert}
            onClick={() => setSelection(firstShortfall.date)}
          >
            {label(firstShortfall.date)} · Для сохранения резервов не хватит{" "}
            {amount(-firstShortfall.available)} <ArrowRight />
          </button>
        )}
        {firstGap && (
          <button
            className={styles.alert}
            onClick={() => setSelection(firstGap.date)}
          >
            {label(firstGap.date)} · Первый отрицательный баланс{" "}
            {amount(firstGap.balance)} <ArrowRight />
          </button>
        )}
        <ForecastChart
          days={timeline}
          index={index}
          select={select}
          hidden={hidden}
        />
      </section>
      <section className={styles.details}>
        <div className={styles.picker}>
          <button
            aria-label="Предыдущий день"
            disabled={!index}
            onClick={() => select(index - 1)}
          >
            <ChevronLeft />
          </button>
          <input
            aria-label="Дата прогноза"
            type="date"
            min={timeline[0].date}
            max={last.date}
            value={day.date}
            onChange={(e) => setSelection(e.target.value)}
          />
          <button
            aria-label="Следующий день"
            disabled={day === last}
            onClick={() => select(index + 1)}
          >
            <ChevronRight />
          </button>
          <button
            className={styles.link}
            onClick={() => openPlan(day.date.slice(0, 7))}
          >
            Открыть план <ArrowRight />
          </button>
        </div>
        <div className={styles.columns}>
          <div>
            <h2>Операции за день</h2>
            {!day.events.length && <p>На этот день ничего не запланировано.</p>}
            {day.events.map((event, i) => (
              <div className={styles.row} key={i}>
                <span>
                  {event.title}
                  <small>
                    {event.kind === "saving"
                      ? "В резерв на цель"
                      : event.kind === "debt"
                        ? "Платёж по долгу"
                        : event.amount > 0
                          ? "Доход"
                          : "Расход"}
                    {event.reserved && " · Из резерва"}
                    {event.date < day.date && " · срок " + label(event.date)}
                  </small>
                </span>
                <strong
                  className={
                    event.kind === "saving"
                      ? styles.saving
                      : event.amount > 0
                        ? styles.income
                        : styles.expense
                  }
                >
                  {event.amount > 0 && !hidden ? "+" : ""}
                  {amount(event.amount)}
                </strong>
              </div>
            ))}
          </div>
          <div aria-live="polite">
            <h2>Остаток к вечеру</h2>
            <div className={styles.row}>
              {index ? "На начало дня" : "Баланс сейчас"}
              <strong>{amount(day.opening)}</strong>
            </div>
            <div className={styles.row}>
              Баланс на конец дня
              <strong className={day.balance < 0 ? styles.expense : undefined}>
                {amount(day.balance)}
              </strong>
            </div>
            <div className={styles.row}>
              Из него на цели<strong>{amount(day.reserved)}</strong>
            </div>
            {day.paymentReserve > 0 && (
              <div className={styles.row}>
                На платежи<strong>{amount(day.paymentReserve)}</strong>
              </div>
            )}
            <div className={styles.row}>
              Свободно
              <strong
                className={day.available < 0 ? styles.expense : styles.link}
              >
                {amount(day.available)}
              </strong>
            </div>
          </div>
        </div>
      </section>
      <p className={styles.note}>
        Расчёт начинается с текущего баланса и учитывает план с сегодняшнего
        дня. Просроченные платежи по долгам и зарезервированные списания
        отнесены на сегодня. Прошлые неподтверждённые операции и
        незапланированные траты не учтены. Взносы на цели со сроком уменьшают
        свободный остаток в конце месяца или в день цели, если он наступит
        раньше. Прогноз не создаёт операций.
      </p>
    </>
  );
}
