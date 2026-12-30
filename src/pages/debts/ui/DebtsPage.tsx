import {
  ReservePayment,
  type ReservationControls,
} from "@/features/reserve-payment";
import { useState, type ComponentProps } from "react";
import {
  Repeat,
  Pencil,
  Landmark,
  Plus,
  Trash2,
  ArrowRight,
  House,
  ShoppingBag,
  Handshake,
  Check,
} from "lucide-react";
import { DebtSummary } from "@/widgets/debt-summary";
import { DebtDialog } from "@/features/manage-debt";
import type { Debt, Projection } from "@/entities/debt";
import { AddTransaction, TransactionDialog } from "@/features/add-transaction";
import {
  type Occurrence,
  type Transaction,
  type Schedule,
  intervals,
  nextOccurrence,
} from "@/entities/transaction";
import { money } from "@/shared/lib/money";
import { iso } from "@/shared/lib/date";
import styles from "./DebtsPage.module.css";

type Props = {
  reserve: ReservationControls;
  installments: Occurrence[];
  rules: Schedule[];
  saveRule: (rule: Schedule) => void;
  removeRule: (id: string) => void;
  projections: Projection[];
  hidden: boolean;
  rows: Transaction[];
  save: (debt: Debt, early?: Transaction) => void;
  remove: (id: string) => void;
  record: (row: Transaction) => void;
  openPlan: (month: string) => void;
};
const icons = {
  Ипотека: House,
  Кредит: Landmark,
  Рассрочка: ShoppingBag,
  "Личный долг": Handshake,
};
const format = (date: string) => date.split("-").reverse().join(".");
export function DebtsPage({
  projections,
  reserve,
  installments,
  rules,
  saveRule,
  removeRule,
  hidden,
  rows,
  save,
  remove,
  record,
  openPlan,
}: Props) {
  const [action, setAction] = useState<
    ComponentProps<typeof DebtDialog>["action"] | null
  >(null);
  const [editing, setEditing] = useState<Schedule | null>(null);
  const today = iso(new Date());
  const subscriptions = rules.filter((rule) => rule.category === "Подписки");
  const [showSubscriptions, setShowSubscriptions] = useState(
    !projections.length && subscriptions.length > 0,
  );
  return (
    <>
      <div className="toolbar">
        <h1>Обязательства</h1>
        {showSubscriptions ? (
          <AddTransaction subscription onAdd={record} onSchedule={saveRule} />
        ) : (
          <button
            className="primary"
            onClick={() => setAction({ type: "create" })}
          >
            <Plus />
            Добавить обязательство
          </button>
        )}
      </div>
      <div className="page-tabs">
        <button
          aria-pressed={!showSubscriptions}
          onClick={() => setShowSubscriptions(false)}
        >
          Кредиты и займы
        </button>
        <button
          aria-pressed={showSubscriptions}
          onClick={() => setShowSubscriptions(true)}
        >
          Подписки
        </button>
      </div>
      {showSubscriptions ? (
        <>
          {editing && (
            <TransactionDialog
              editing={{ rule: editing, rows }}
              close={() => setEditing(null)}
              schedule={(rule) => {
                saveRule(rule);
                setEditing(null);
              }}
            />
          )}
          {!subscriptions.length && (
            <section className={styles.empty}>
              <span>
                <Repeat />
              </span>
              <h2>Пока нет подписок</h2>
              <p>
                Добавьте сервис и укажите дату списания. Подписка появится в
                плане и прогнозе. Подтверждайте расходы в плане.
              </p>
            </section>
          )}
          <div className={styles.grid}>
            {subscriptions.map((rule) => {
              const next = nextOccurrence(rule, rows, today);
              return (
                <section className={styles.card} key={rule.id}>
                  <div className={styles.heading}>
                    <span>
                      <Repeat />
                    </span>
                    <div>
                      <h2>{rule.title}</h2>
                      <small>
                        {intervals[rule.interval]}
                        {rule.end && " · до " + format(rule.end)}
                      </small>
                    </div>
                    <button
                      className={styles.edit}
                      title="Редактировать подписку"
                      aria-label={"Редактировать подписку " + rule.title}
                      onClick={() => setEditing(rule)}
                    >
                      <Pencil />
                    </button>
                    <button
                      aria-label={"Удалить подписку " + rule.title}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Удалить подписку «" +
                              rule.title +
                              "» из плана? Подтверждённые расходы останутся в истории. Это не отменит подписку в самом сервисе.",
                          )
                        )
                          removeRule(rule.id);
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                  {next ? (
                    <button
                      className={styles.next}
                      onClick={() => openPlan(next.date.slice(0, 7))}
                    >
                      <span>
                        {next.date === today
                          ? "Сегодня"
                          : "Следующее списание · " + format(next.date)}
                      </span>
                      <b>{money(-next.amount, hidden)}</b>
                      <ArrowRight />
                    </button>
                  ) : (
                    <p>Нет предстоящих списаний</p>
                  )}
                  {next && <ReservePayment item={next} controls={reserve} />}
                  {next && (
                    <small className={styles.hint}>
                      Подтвердить, пропустить или изменить сумму можно в плане.
                    </small>
                  )}
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <DebtSummary projections={projections} hidden={hidden} />
          {!projections.length && (
            <section className={styles.empty}>
              <span>
                <Landmark />
              </span>
              <h2>Пока нет кредитов и займов</h2>
              <p>
                Добавьте ипотеку, кредит, рассрочку или личный долг. Ежемесячные
                платежи появятся в разделе «План».
              </p>
            </section>
          )}
          <div className={styles.grid}>
            {projections.map((projection) => {
              const { debt, balance, pending, history } = projection;
              const Icon = icons[debt.kind];
              const next = pending[0];
              const payment = installments.find(
                (item) => item.debtId === debt.id && item.status === "pending",
              );
              const percent = balance
                ? Math.floor((100 * (debt.original - balance)) / debt.original)
                : 100;
              return (
                <section className={styles.card} key={debt.id}>
                  <div className={styles.heading}>
                    <span>
                      <Icon />
                    </span>
                    <div>
                      <h2>{debt.title}</h2>
                      <small>
                        {debt.kind} · {(debt.rate / 100).toLocaleString("ru")}%
                        годовых
                      </small>
                    </div>
                    <button
                      aria-label={"Удалить " + debt.title}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Удалить обязательство «" +
                              debt.title +
                              "» и будущие платежи? Расходы останутся в истории.",
                          )
                        )
                          remove(debt.id);
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                  <div className={styles.numbers}>
                    <strong>{money(balance, hidden)}</strong>
                    <small>из {money(debt.original, hidden)}</small>
                  </div>
                  <progress
                    value={debt.original - balance}
                    max={debt.original}
                    aria-label="Погашено"
                  />
                  <div className="between">
                    <small>Погашено {percent}%</small>
                    <small>
                      {next
                        ? "До " + format(pending.at(-1)!.date)
                        : "Долг закрыт"}
                    </small>
                  </div>
                  {next && (
                    <>
                      <button
                        className={styles.next}
                        onClick={() => openPlan(next.date.slice(0, 7))}
                      >
                        <span>
                          {next.date < today
                            ? "Просрочено"
                            : next.date === today
                              ? "Сегодня"
                              : "Следующий платёж"}{" "}
                          · {format(next.date)}
                        </span>
                        <b>{money(next.amount, hidden)}</b>
                        <ArrowRight />
                      </button>
                      {payment && (
                        <ReservePayment item={payment} controls={reserve} />
                      )}
                      <div className={styles.buttons}>
                        <button
                          onClick={() =>
                            setAction({ type: "change", projection })
                          }
                        >
                          Изменить платёж
                        </button>
                        <button
                          disabled={next.date < today}
                          onClick={() =>
                            setAction({ type: "prepay", projection })
                          }
                        >
                          Погасить досрочно
                        </button>
                      </div>
                      {next.date < today && (
                        <small>
                          Перед досрочным погашением подтвердите просроченный
                          платёж в плане.
                        </small>
                      )}
                    </>
                  )}
                  <details>
                    <summary>
                      График платежей · {pending.length} осталось
                    </summary>
                    <div className={styles.scroll}>
                      <table>
                        <thead>
                          <tr>
                            <th>Дата</th>
                            <th>Платёж</th>
                            <th>Проценты</th>
                            <th>В долг</th>
                            <th>Остаток</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...history, ...pending].map((item, i) => (
                            <tr key={i}>
                              <td>
                                {item.paid && <Check aria-label="Учтено" />}
                                {format(item.date)}
                                {item.early && <small>Досрочно</small>}
                              </td>
                              <td>{money(item.amount, hidden)}</td>
                              <td>
                                {money(item.amount - item.principal, hidden)}
                              </td>
                              <td>{money(item.principal, hidden)}</td>
                              <td>{money(item.remaining, hidden)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <small>
                      Прогноз по месячной ставке без комиссий. Фактические суммы
                      могут отличаться.
                    </small>
                  </details>
                </section>
              );
            })}
          </div>
        </>
      )}
      {action && (
        <DebtDialog
          action={action}
          close={() => setAction(null)}
          rows={rows}
          save={save}
          record={record}
        />
      )}
    </>
  );
}
