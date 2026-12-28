import type { Category } from "../model/types";
import {
  Repeat,
  Landmark,
  ShoppingCart,
  Car,
  Utensils,
  ShoppingBag,
  House,
  Ellipsis,
  BriefcaseBusiness,
  Banknote,
  Music,
  Film,
  Coffee,
  ArrowLeftRight,
} from "lucide-react";

export const categories = {
  Подписки: [Repeat, "var(--category-subscription)"],
  Обязательства: [Landmark, "var(--category-debt)"],
  Продукты: [ShoppingCart, "var(--category-groceries)"],
  Покупки: [ShoppingBag, "var(--category-shopping)"],
  "Кафе и рестораны": [Utensils, "var(--category-dining)"],
  Транспорт: [Car, "var(--category-transport)"],
  Развлечения: [Film, "var(--category-entertainment)"],
  Жильё: [House, "var(--category-housing)"],
  Другое: [Ellipsis, "var(--category-other)"],
  Зарплата: [BriefcaseBusiness, "var(--category-salary)"],
  Переводы: [ArrowLeftRight, "var(--category-transfer)"],
  "Прочие доходы": [Banknote, "var(--category-income)"],
} as const satisfies Record<Category, readonly [typeof Car, string]>;

export const icons: Record<string, typeof Car> = {
  "Яндекс Музыка": Music,
  Кофемания: Coffee,
};
