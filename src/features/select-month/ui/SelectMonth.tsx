import styles from "./SelectMonth.module.css";
import { CalendarDays, ChevronDown } from "lucide-react";
import { monthLabel, iso } from "@/shared/lib/date";

type Props = {
  month: string;
  onChange: (month: string) => void;
  available: string[];
};

export function SelectMonth({ month, onChange, available }: Props) {
  const today = new Date();
  const months = Array.from({ length: 12 }, (_, i) =>
    iso(new Date(today.getFullYear(), today.getMonth() - i, 1)).slice(0, 7),
  );
  return (
    <div className={styles.month}>
      <CalendarDays />
      {monthLabel(month)}
      <ChevronDown />
      <select
        aria-label="Месяц"
        value={month}
        onChange={(e) => onChange(e.target.value)}
      >
        {[...new Set([...months, ...available])]
          .sort()
          .reverse()
          .map((m) => (
            <option value={m} key={m}>
              {monthLabel(m)}
            </option>
          ))}
      </select>
    </div>
  );
}
