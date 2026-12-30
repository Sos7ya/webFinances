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
  openAuth,
  openBackup,
}: {
  page: Page;
  name?: string;
  openAuth?: () => void;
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
          <img src={import.meta.env.BASE_URL + "webfinance.svg"} width="40" height="40" alt="" />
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
              {openAuth && (
                <button onClick={() => { menu.current?.close(); openAuth(); }}>
                  <UserRound /> Профиль и вход
                </button>
              )}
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
