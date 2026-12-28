import { useState } from "react";
import { Plus } from "lucide-react";
import type { Transaction, Schedule } from "@/entities/transaction";
import { TransactionDialog } from "./TransactionDialog";

export function AddTransaction({
  onAdd,
  onSchedule,
  planMonth,
  subscription,
}: {
  planMonth?: string;
  subscription?: boolean;
  onSchedule: (rule: Schedule) => void;
  onAdd: (row: Transaction) => void;
}) {
  const [adding, setAdding] = useState(false);
  return (
    <>
      <button className="primary" onClick={() => setAdding(true)}>
        <Plus />
        {subscription
          ? "Добавить подписку"
          : planMonth
            ? "Добавить в план"
            : "Добавить операцию"}
      </button>
      {adding && (
        <TransactionDialog
          subscription={subscription}
          planMonth={planMonth}
          schedule={(rule) => {
            onSchedule(rule);
            setAdding(false);
          }}
          close={() => setAdding(false)}
          save={(row) => {
            onAdd(row);
            setAdding(false);
          }}
        />
      )}
    </>
  );
}
