export function iso(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export const monthLabel = (month: string) => {
  const label = new Date(month + "-01T12:00").toLocaleString("ru", {
    month: "long",
  });
  return label[0].toUpperCase() + label.slice(1) + " " + month.slice(0, 4);
};

export function dayLabel(date: string, today = new Date()) {
  if (date === iso(today)) return "Сегодня";
  const previous = new Date(today);
  previous.setDate(previous.getDate() - 1);
  if (date === iso(previous)) return "Вчера";
  return new Date(date + "T12:00").toLocaleDateString("ru", {
    day: "numeric",
    month: "short",
  });
}

export function reportingDays(month: string, today: Date) {
  if (month === iso(today).slice(0, 7)) return today.getDate();
  const [year, number] = month.split("-").map(Number);
  return new Date(year, number, 0).getDate();
}
