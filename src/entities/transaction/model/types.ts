export const expenseCategories = [
  "Продукты",
  "Покупки",
  "Кафе и рестораны",
  "Транспорт",
  "Развлечения",
  "Жильё",
  "Подписки",
  "Другое",
] as const;

export const incomeCategories = [
  "Зарплата",
  "Переводы",
  "Прочие доходы",
] as const;

export type Category =
  | "Обязательства"
  | (typeof expenseCategories)[number]
  | (typeof incomeCategories)[number];

export type Transaction = {
  scheduleId?: string;
  debtId?: string;
  principal?: number;
  title: string;
  category: Category;
  date: string;
  /** Сумма в копейках. Расходы хранятся со знаком минус. */
  amount: number;
};

// У фактической записи есть собственный ID, независимый от источника в плане.
export type StoredTransaction = Transaction & { id: string };
export type TransactionFields = Pick<
  Transaction,
  "title" | "category" | "date" | "amount"
>;
