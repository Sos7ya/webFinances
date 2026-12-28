import { useRef } from "react";
import { ThemeSelect } from "@/features/select-theme";
import { initials } from "@/entities/profile";
import styles from "./Header.module.css";
import {
  Menu,
  X,
  Target,
  Database,
  Landmark,
  CalendarDays,
  UserRound,
  LayoutGrid,
  ArrowLeftRight,
  ChartNoAxesCombined,
} from "lucide-react";

export const pages = {
  overview: { title: "Обзор", Icon: LayoutGrid },
  transactions: { title: "Операции", Icon: ArrowLeftRight },
  plan: { title: "План", Icon: CalendarDays },
  debts: { title: "Обязательства", Icon: Landmark },
  goals: { title: "Цели", Icon: Target },
  analytics: { title: "Аналитика", Icon: ChartNoAxesCombined },
};

export type Page = keyof typeof pages;

export function Header({
  page,
  navigate,
  name,
  openBackup,
}: {
  page: Page;
  name?: string;
  openBackup: () => void;
  navigate: (page: Page) => void;
}) {
  const menu = useRef<HTMLDialogElement>(null);
  return (
    <header>
      <div className={`wrap ${styles.bar}`}>
        <button
          className={styles.iconButton}
          aria-label="Открыть меню"
          title="Меню"
          aria-haspopup="dialog"
          aria-controls="navigation"
          onClick={() => menu.current?.showModal()}
        >
          <Menu />
        </button>
        <button className={styles.brand} onClick={() => navigate("overview")}>
          <svg width="40" height="36" viewBox="0 0 40 36" aria-hidden>
            <path fill="var(--accent)" d="M0 5h8l6 17 6-17h8L18 32h-8z" />
            <path
              fill="var(--logo-light)"
              d="M19 21l4-11 4 12 6-17h7L31 32h-8z"
            />
          </svg>
          WebFinance
        </button>
        <dialog
          ref={menu}
          className={styles.drawer}
          id="navigation"
          aria-labelledby="menu-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) menu.current?.close();
          }}
        >
          <div className={styles.panel}>
            <div className={styles.heading}>
              <h2 id="menu-title">Меню</h2>
              <button
                className={styles.iconButton}
                aria-label="Закрыть меню"
                onClick={() => menu.current?.close()}
              >
                <X />
              </button>
            </div>
            <nav aria-label="Разделы приложения">
              {(Object.keys(pages) as Page[]).map((key) => {
                const { title, Icon } = pages[key];
                return (
                  <button
                    key={key}
                    aria-current={page === key ? "page" : undefined}
                    onClick={() => {
                      menu.current?.close();
                      navigate(key);
                    }}
                  >
                    <Icon />
                    {title}
                  </button>
                );
              })}
            </nav>
          </div>
        </dialog>
        <div className={styles.tools}>
          <ThemeSelect />
          <button
            className={styles.backup}
            aria-label="Экспорт и импорт данных"
            title="Экспорт и импорт данных"
            onClick={openBackup}
          >
            <Database />
            <span>Данные</span>
          </button>
          <div className={styles.avatar} title={name}>
            {name ? initials(name) : <UserRound />}
          </div>
        </div>
      </div>
    </header>
  );
}
