import { TransactionHistory } from "@/widgets/transaction-history";
import type { Transaction } from "@/entities/transaction";
import { useState } from "react";

export function TransactionsPage({
  transactions,
  hidden,
}: {
  transactions: Transaction[];
  hidden: boolean;
}) {
  const [query, setQuery] = useState("");
  return (
    <TransactionHistory
      transactions={transactions}
      hidden={hidden}
      query={query}
      onSearch={setQuery}
    />
  );
}
