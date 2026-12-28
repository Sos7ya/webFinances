export function money(value: number, hidden: boolean) {
  return hidden
    ? "••••• ₽"
    : (value / 100).toLocaleString("ru", {
        minimumFractionDigits: value % 100 ? 2 : 0,
      }) + " ₽";
}
export function parseBalance(input: string): number | null {
  const value = input.trim();
  if (!value) return 0;
  if (
    !/^-?(?:\d{1,9}|\d{1,3}(?:[ \u00a0\u202f]\d{3}){1,2})(?:[.,]\d{1,2})?$/.test(
      value,
    )
  )
    return null;
  const [whole, fraction = ""] = value.replace(/\s/g, "").split(/[.,]/);
  const kopecks = Number(fraction.padEnd(2, "0"));
  return Number(whole) * 100 + (whole.startsWith("-") ? -kopecks : kopecks);
}
