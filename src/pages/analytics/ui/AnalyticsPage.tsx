import { useState, type ReactNode } from "react";
import { FinancialSummary } from "@/widgets/financial-summary";
import { ExpenseBreakdown } from "@/widgets/expense-breakdown";
import type { Report } from "@/entities/transaction";
import type { Forecast } from "@/features/forecast";
import { BalanceForecast } from "./BalanceForecast";
import styles from "./AnalyticsPage.module.css";

type Props = {
  report: Report;
  hidden: boolean;
  onToggle: () => void;
  controls: ReactNode;
  showForecast: boolean;
  onViewChange: (showForecast: boolean) => void;
  forecast: Forecast;
  onPeriod: (days: number) => void;
  openPlan: (month: string) => void;
};

export function AnalyticsPage({
  report,
  hidden,
  onToggle,
  controls,
  showForecast,
  onViewChange,
  forecast,
  onPeriod,
  openPlan,
}: Props) {
  const [selection, setSelection] = useState("");
  return (
    <>
      <div className={styles.heading}>
        <h1>Аналитика</h1>
        <div className="page-tabs" role="group" aria-label="Вид аналитики">
          <button
            aria-pressed={!showForecast}
            onClick={() => onViewChange(false)}
          >
            За месяц
          </button>
          <button
            aria-pressed={showForecast}
            onClick={() => onViewChange(true)}
          >
            Прогноз
          </button>
        </div>
      </div>
      <div className={"toolbar " + styles.filters}>
        {showForecast ? (
          <div
            className={styles.period}
            role="group"
            aria-label="Период прогноза"
          >
            {[30, 90, 365].map((days) => (
              <button
                key={days}
                aria-pressed={forecast.timeline.length === days}
                onClick={() => onPeriod(days)}
              >
                {days} дней
              </button>
            ))}
          </div>
        ) : (
          controls
        )}
      </div>
      {showForecast ? (
        <BalanceForecast
          selection={selection}
          setSelection={setSelection}
          forecast={forecast}
          hidden={hidden}
          openPlan={openPlan}
        />
      ) : (
        <>
          <FinancialSummary
            report={report}
            hidden={hidden}
            onToggle={onToggle}
          />
          <ExpenseBreakdown report={report} hidden={hidden} expanded />
        </>
      )}
    </>
  );
}
