import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Wallet, Sparkles } from "lucide-react";
import { saveProfile, type Profile } from "@/entities/profile";
import { parseBalance } from "@/shared/lib/money";
import styles from "./WelcomeDialog.module.css";

export function WelcomeDialog({
  onComplete,
  openAuth,
  openBackup,
}: {
  openAuth?: () => void;
  openBackup: () => void;
  onComplete: (profile: Profile) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const openingBalance = parseBalance(String(data.get("balance")));
    if (!name) return setError("Введите имя.");
    if (openingBalance === null)
      return setError("Укажите сумму до 999 999 999,99 ₽, например 12 500,50.");
    const profile = { name, openingBalance };
    try {
      saveProfile(profile);
    } catch {
      setError(
        "Не удалось сохранить профиль. Проверьте доступ к хранилищу браузера.",
      );
      return;
    }
    onComplete(profile);
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="welcome-title"
      onCancel={(event) => event.preventDefault()}
    >
      <div className={styles.mark} aria-hidden="true">
        <Wallet />
        <Sparkles />
      </div>
      <h2 id="welcome-title">Добро пожаловать!</h2>
      <p>Настроим WebFinance для вас.</p>
      {openAuth && (
        <button className={styles.restore} onClick={openAuth}>Профиль и вход</button>
      )}
      <form onSubmit={submit} onInput={() => setError("")}>
        <label>
          Как к вам обращаться?
          <input
            name="name"
            autoComplete="given-name"
            placeholder="Ваше имя"
            required
            maxLength={60}
          />
        </label>
        <label>
          <span className="between">
            Текущий баланс <small>Необязательно</small>
          </span>
          <span className={styles.amount}>
            <input
              name="balance"
              inputMode="decimal"
              placeholder="0,00"
              aria-describedby="balance-help"
            />
            <span aria-hidden="true">₽</span>
          </span>
        </label>
        <small id="balance-help" className={styles.hint}>
          Оставьте поле пустым, чтобы начать с нуля. Начальный баланс не
          учитывается в доходах.
        </small>
        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}
        <button type="submit" className="primary">
          Начать учёт <ArrowRight />
        </button>
      </form>
      <button className={styles.restore} onClick={openBackup}>
        Импортировать данные из копии
      </button>
    </dialog>
  );
}
