import { useEffect, useRef, useState } from "react";
import { Download, Upload, FileJson, X } from "lucide-react";
import { projectDebt } from "@/entities/debt";
import { iso } from "@/shared/lib/date";
import { restoreBackup, serializeBackup, type Snapshot } from "../model/backup";
import { parseBackup } from "../model/validate";
import styles from "./BackupDialog.module.css";

function download(data: Snapshot) {
  const blob = new Blob([serializeBackup(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "webfinance-" + iso(new Date()) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

type Props = { current: Snapshot; close: () => void; onRestore: () => void };
export function BackupDialog({ current, close, onRestore }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ReturnType<typeof parseBackup> | null>(
    null,
  );
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const hasData =
    !!current.profile ||
    current.transactions.length > 0 ||
    current.schedules.length > 0 ||
    current.debts.length > 0 ||
    current.goals.length > 0;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function read(file: File) {
    setReading(true);
    setError("");
    try {
      if (file.size > 20 * 1024 * 1024)
        throw new Error("Размер файла превышает 20 МБ.");
      const backup = parseBackup(await file.text());
      const { transactions, debts } = backup.data;
      if (debts.some((debt) => projectDebt(debt, transactions).problem))
        throw new Error("Не удалось построить график погашения долга.");
      setPreview(backup);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Не удалось открыть файл.",
      );
    } finally {
      setReading(false);
    }
  }
  function restore() {
    if (!preview) return;
    try {
      restoreBackup(preview.data, localStorage);
    } catch {
      setError(
        "Не удалось импортировать данные. Проверьте доступ к хранилищу и свободное место в браузере.",
      );
      return;
    }
    onRestore();
  }
  return (
    <dialog
      ref={ref}
      onCancel={close}
      className={styles.dialog}
      aria-labelledby="backup-heading"
    >
      <div className="between">
        <h2 id="backup-heading">
          {preview
            ? "Проверка копии"
            : hasData
              ? "Экспорт и импорт"
              : "Импорт данных"}
        </h2>
        <button aria-label="Закрыть" onClick={close}>
          <X />
        </button>
      </div>
      {preview ? (
        <>
          <div className={styles.file}>
            <FileJson />
            <div>
              <b>{preview.data.profile?.name ?? "Без профиля"}</b>
              <small>
                Копия от {new Date(preview.exportedAt).toLocaleString("ru")}
              </small>
            </div>
          </div>
          <dl>
            {(
              [
                ["transactions", "Операции"],
                ["schedules", "Регулярные операции"],
                ["debts", "Обязательства"],
                ["goals", "Цели"],
              ] as const
            ).map(([field, label]) => (
              <div key={field} className="between">
                <dt>{label}</dt>
                <dd>
                  {hasData && <span>{current[field].length} → </span>}
                  {preview.data[field].length}
                </dd>
              </div>
            ))}
          </dl>
          {hasData ? (
            <div className={styles.warning}>
              Импорт полностью заменит профиль и все данные в этом браузере.
              Записи не объединяются.
              <button onClick={() => download(current)}>
                <Download />
                Скачать текущие данные
              </button>
            </div>
          ) : (
            <p>Профиль и данные из копии будут сохранены в этом браузере.</p>
          )}
          <div className={styles.actions}>
            <button
              onClick={() => {
                setPreview(null);
                setError("");
              }}
            >
              Назад
            </button>
            <button className="primary" onClick={restore}>
              {hasData ? "Заменить данные" : "Импортировать"}
            </button>
          </div>
        </>
      ) : (
        <>
          <p>
            Копия WebFinance включает профиль, начальный баланс, операции,
            расписания, цели, накопления и долги с историей погашений.
          </p>
          {hasData && (
            <button className={styles.option} onClick={() => download(current)}>
              <Download />
              <span>
                Экспортировать данные<small>Скачать резервную копию JSON</small>
              </span>
            </button>
          )}
          <button
            className={styles.option}
            disabled={reading}
            onClick={() => input.current?.click()}
          >
            <Upload />
            <span>
              {reading ? "Проверяем файл…" : "Импортировать данные"}
              <small>Выбрать файл WebFinance в формате JSON</small>
            </span>
          </button>
          <input
            hidden
            ref={input}
            type="file"
            accept=".json,application/json"
            aria-label="Файл резервной копии"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void read(file);
            }}
          />
          <small>
            Файл обрабатывается на устройстве. Копия содержит финансовые данные
            в открытом виде.
          </small>
        </>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </dialog>
  );
}
