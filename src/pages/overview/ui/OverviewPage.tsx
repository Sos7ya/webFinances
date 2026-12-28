import type { ReactNode } from "react";
import styles from "./OverviewPage.module.css";
import { TransactionHistory } from "@/widgets/transaction-history";
import { FinancialSummary } from "@/widgets/financial-summary";
import { ExpenseBreakdown } from "@/widgets/expense-breakdown";
import type { Report } from "@/entities/transaction";

type Props = {
  forecastSummary: ReactNode;
  savingsSummary: ReactNode;
  debtSummary: ReactNode;
  upcoming: ReactNode;
  report: Report;
  hidden: boolean;
  onToggle: () => void;
  onViewAll: () => void;
};

export function OverviewPage(props: Props) {
  const { report, hidden, onToggle } = props;
  return (
    <>
      <FinancialSummary report={report} hidden={hidden} onToggle={onToggle} />
      {props.forecastSummary}
      {props.savingsSummary}
      {props.debtSummary}
      {props.upcoming}
      <div className={styles.panels}>
        <TransactionHistory
          transactions={report.transactions.slice(0, 6)}
          hidden={hidden}
          onViewAll={props.onViewAll}
        />
        <ExpenseBreakdown report={report} hidden={hidden} />
      </div>
    </>
  );
}
