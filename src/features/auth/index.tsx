import { useEffect, useRef, useState } from "react";
import { X, UserRound } from "lucide-react";
import styles from "./Auth.module.css";

export const authEnabled = import.meta.env.DEV || import.meta.env.VITE_AUTH_ENABLED === "true";
const names = { yandex: "Яндекс ID", google: "Google" };
type Provider = keyof typeof names;
interface Session {
  providers: Provider[];
  user: { id: string; linked: Provider[]; canLink: boolean } | null;
}

async function request(path: string, method = "GET") {
  const response = await fetch("/api/v1/" + path, {
    method,
    headers: { "X-WebFinance": "1" },
    credentials: "same-origin",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error();
  return response;
}

export function AuthDialog({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [session, setSession] = useState<Session>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(() =>
    new URLSearchParams(location.search).get("auth") === "failed"
      ? "Не удалось завершить вход или привязку. Попробуйте ещё раз."
      : "",
  );

  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    const url = new URL(location.href);
    url.searchParams.delete("auth");
    history.replaceState(history.state, "", url);
    let active = true;
    request("session")
      .then((r) => r.json())
      .then((value: Session) => { if (active) setSession(value); })
      .catch(() => { if (active) setMessage("Сервис входа недоступен. Попробуйте позже."); });
    return () => {
      active = false;
      modal.close();
    };
  }, []);

  const user = session?.user;
  async function perform(provider?: Provider, all = false) {
    setBusy(true);
    setMessage("");
    try {
      if (provider) {
        const response = await request("auth/" + provider + (user ? "/link" : "/login"), "POST");
        const { url } = await response.json();
        location.assign(url);
        return;
      }
      await request(all ? "sessions" : "session", "DELETE");
      setSession((value) => value && { ...value, user: null });
    } catch {
      setMessage("Действие не выполнено. Откройте окно заново и повторите попытку.");
    }
    setBusy(false);
  }

  const available = session?.providers.filter((name) => !user?.linked.includes(name)) ?? [];
  return (
    <dialog ref={ref} aria-labelledby="auth-title" onCancel={close} className={styles.dialog}>
      <div className="between">
        <h2 id="auth-title">{user ? "Профиль WebFinance" : "Вход в WebFinance"}</h2>
        <button type="button" aria-label="Закрыть" onClick={close}><X /></button>
      </div>
      <div className={styles.details}>
        {message && <div role="alert">{message}</div>}
        {!session && !message && <small>Проверяем вход…</small>}
        {session && !session.providers.length && <small>Вход через Яндекс ID и Google пока не настроен.</small>}
        {user && <strong><UserRound /> Вход выполнен · {user.linked.map((p) => names[p]).join(", ")}</strong>}
        {user && available.length > 0 && (
          <small>{user.canLink
            ? "Привязанный аккаунт сможет открывать этот же профиль."
            : "Чтобы привязать второй способ входа, выйдите и войдите снова."}</small>
        )}
        {(!user || user.canLink) && available.map((provider) => (
          <button type="button" key={provider} disabled={busy} onClick={() => perform(provider)}>
            {user ? "Привязать " : "Войти через "}{names[provider]}
          </button>
        ))}
        <small>Финансы хранятся только в этом браузере. Вход не переносит данные на сервер, а выход не удаляет их с устройства.</small>
        {user ? <>
          <button disabled={busy} onClick={() => perform()}>Выйти</button>
          <button disabled={busy} onClick={() => perform(undefined, true)}>Выйти на всех устройствах</button>
        </> : <button onClick={close}>Продолжить без входа</button>}
      </div>
    </dialog>
  );
}
