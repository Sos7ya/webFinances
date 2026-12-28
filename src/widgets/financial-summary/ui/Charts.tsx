import styles from "./FinancialSummary.module.css";

export function Waves() {
  return (
    <svg
      className={styles.waves}
      viewBox="0 0 400 155"
      preserveAspectRatio="none"
      aria-hidden
    >
      {Array.from({ length: 36 }, (_, i) => (
        <path
          key={i}
          d={`M-20 ${130 + i * 1.6} C130 ${42 + i * 4},195 ${245 - i * 4},300 ${90 + i * 1.6} S410 ${70 + i * 2},460 15`}
          fill="none"
          stroke="var(--on-brand)"
          opacity=".23"
          strokeWidth=".8"
        />
      ))}
    </svg>
  );
}

export function Spark({
  income,
  values,
}: {
  income: boolean;
  values: number[];
}) {
  const id = income ? "green" : "red";
  const step = 400 / (values.length - 1);
  const total = values[values.length - 1];
  let line = "M0 56";
  let previous = 56;
  for (let i = 1; i < values.length; i++) {
    const y = 56 - (47 * values[i]) / total;
    const middle = (i - 0.5) * step;
    line += ` C${middle} ${previous} ${middle} ${y} ${i * step} ${y}`;
    previous = y;
  }
  return (
    <svg
      className={styles.spark}
      viewBox="0 0 400 70"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".22" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
        </linearGradient>
      </defs>
      <path d={line + " V70 H0Z"} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}
