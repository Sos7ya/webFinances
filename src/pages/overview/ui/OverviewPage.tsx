import type { ReactNode } from "react";
import styles from "./OverviewPage.module.css";
import { TransactionHistory } from "@/widgets/transaction-history";
import { FinancialSummary } from "@/widgets/financial-summary";
import { ExpenseBreakdown } from "@/widgets/expense-breakdown";
import type { Report, StoredTransaction } from "@/entities/transaction";

type Props = {
  forecastSummary: ReactNode;
  savingsSummary: ReactNode;
  debtSummary: ReactNode;
  upcoming: ReactNode;
  report: Report;
  hidden: boolean;
  onToggle: () => void;
  onEdit: (row: StoredTransaction) => void;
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
          onEdit={props.onEdit}
          onViewAll={props.onViewAll}
        />
        <ExpenseBreakdown report={report} hidden={hidden} />
      </div>
    </>
  );
}
