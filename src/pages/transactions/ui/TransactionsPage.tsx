import { TransactionHistory } from "@/widgets/transaction-history";
import type { StoredTransaction } from "@/entities/transaction";
import { useState } from "react";

export function TransactionsPage({
  transactions,
  onEdit,
  hidden,
}: {
  transactions: StoredTransaction[];
  onEdit: (row: StoredTransaction) => void;
  hidden: boolean;
}) {
  const [query, setQuery] = useState("");
  return (
    <TransactionHistory
      transactions={transactions}
      onEdit={onEdit}
      hidden={hidden}
      query={query}
      onSearch={setQuery}
    />
  );
}
