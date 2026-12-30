import { AuthDialog, authEnabled } from "@/features/auth";
import { ForecastSummary } from "@/widgets/forecast-summary";
import { buildForecast, monthEnd } from "@/features/forecast";
import { GoalsPage } from "@/pages/goals";
import { useGoals, savingsSummary } from "@/entities/goal";
import { SavingsSummary } from "@/widgets/savings-summary";
import { BackupDialog } from "@/features/backup";
import { DebtsPage } from "@/pages/debts";
import { DebtSummary } from "@/widgets/debt-summary";
import {
  type Debt,
  useDebts,
  projectDebt,
  plannedPayments,
} from "@/entities/debt";
import { ChevronLeft, ChevronRight, Undo2, X } from "lucide-react";
import { PlanPage } from "@/pages/plan";
import { Upcoming } from "@/widgets/upcoming";
import { useState, useMemo } from "react";
import { loadProfile } from "@/entities/profile";
import { WelcomeDialog } from "@/features/onboarding";
import { Header, pages, type Page } from "./ui/Header";
import { OverviewPage } from "@/pages/overview";
import { TransactionsPage } from "@/pages/transactions";
import { AnalyticsPage } from "@/pages/analytics";
import {
  AddTransaction,
  EditTransactionDialog,
} from "@/features/add-transaction";
import { SelectMonth } from "@/features/select-month";
import {
  type Transaction,
  type StoredTransaction,
  type Schedule,
  type Occurrence,
  toggleReservation,
  keepReservations,
  subscriptionReserves,
  useTransactions,
  monthlyReport,
  useSchedules,
  shiftMonth,
} from "@/entities/transaction";
import { iso, reportingDays, monthLabel } from "@/shared/lib/date";

export function App() {
  const [revision, setRevision] = useState(0);
  return (
    <Workspace
      key={revision}
      onRestore={() => setRevision((value) => value + 1)}
      restored={revision > 0}
    />
  );
}

function Workspace({
  onRestore,
  restored,
}: {
  onRestore: () => void;
  restored: boolean;
}) {
  const [auth, setAuth] = useState(() =>
    authEnabled && new URLSearchParams(location.search).has("auth"),
  );
  const openAuth = authEnabled ? () => setAuth(true) : undefined;
  const [backup, setBackup] = useState(false);
  const [notice, setNotice] = useState(restored);
  const openBackup = () => setBackup(true);

  const {
    rows,
    addTransaction,
    error,
    updateTransaction,
    removeTransaction,
    removed,
    undoDelete,
    dismissRemoval,
  } = useTransactions();
  const [editing, setEditing] = useState<StoredTransaction | null>(null);
  const {
    rules,
    saveRule: persistRule,
    removeRule,
    scheduleError,
  } = useSchedules();
  const { debts, saveDebt: persistDebt, removeDebt, debtError } = useDebts();
  const projections = useMemo(
    () => debts.map((debt) => projectDebt(debt, rows)),
    [debts, rows],
  );
  const installments = useMemo(
    () => plannedPayments(projections),
    [projections],
  );
  const [profile, setProfile] = useState(loadProfile);
  const openingBalance = profile?.openingBalance ?? 0;
  const [page, setPage] = useState<Page>("overview");
  const today = new Date();
  const current = iso(today).slice(0, 7);
  const [month, setMonth] = useState(current);
  const [planMonth, setPlanMonth] = useState(current);
  function openPlan(value: string) {
    setPlanMonth(value);
    setPage("plan");
  }
  const [hidden, setHidden] = useState(false);
  const days = reportingDays(month, today);
  const report = useMemo(
    () => monthlyReport(rows, month, days, openingBalance),
    [rows, month, days, openingBalance],
  );
  const { goals, goalError, saveGoal, removeGoal } = useGoals();
  const reservations = useMemo(
    () => [
      ...installments.filter((item) => item.reserved),
      ...rules.flatMap((rule) => subscriptionReserves(rule, rows)),
    ],
    [installments, rules, rows],
  );
  const paymentReserve = reservations.reduce(
    (sum, item) => sum - item.amount,
    0,
  );
  const savings = {
    ...savingsSummary(goals, report.balance - paymentReserve),
    paymentReserve,
  };
  function saveRule(rule: Schedule) {
    persistRule(keepReservations(rule, subscriptionReserves(rule, rows)));
  }
  function saveDebt(debt: Debt, early?: Transaction) {
    if (!debt.reservations) return persistDebt(debt);
    persistDebt(
      keepReservations(
        debt,
        plannedPayments([projectDebt(debt, early ? [early, ...rows] : rows)]),
      ),
    );
  }
  function toggle(item: Occurrence) {
    if (item.debtId) {
      const debt = debts.find((d) => d.id === item.debtId);
      if (debt) persistDebt(toggleReservation(debt, item, savings.available));
    } else {
      const rule = rules.find((r) => r.id === item.scheduleId);
      if (rule) persistRule(toggleReservation(rule, item, savings.available));
    }
  }
  const reservationControls = { available: savings.available, toggle };
  const [horizon, setHorizon] = useState(30);
  const [showForecast, setShowForecast] = useState(false);
  const forecastDays = page === "analytics" ? horizon : 30;
  const todayKey = iso(today);
  const projection = useMemo(
    () => ({
      today: todayKey,
      balance: report.balance,
      rules,
      rows,
      goals,
      installments,
      reservations,
    }),
    [todayKey, report.balance, rules, rows, goals, installments, reservations],
  );
  const forecast = useMemo(
    () => buildForecast({ ...projection, days: forecastDays }),
    [projection, forecastDays],
  );
  const summary = { report, hidden, onToggle: () => setHidden(!hidden) };
  const controls = (
    <>
      {page === "plan" ? (
        <div className="plan-month">
          <button
            aria-label="Предыдущий месяц"
            disabled={planMonth === "1900-01"}
            onClick={() => setPlanMonth(shiftMonth(planMonth, -1))}
          >
            <ChevronLeft />
          </button>
          <button
            title="Вернуться к текущему месяцу"
            onClick={() => setPlanMonth(current)}
          >
            {monthLabel(planMonth)}
          </button>
          <button
            aria-label="Следующий месяц"
            disabled={planMonth === "9999-12"}
            onClick={() => setPlanMonth(shiftMonth(planMonth, 1))}
          >
            <ChevronRight />
          </button>
        </div>
      ) : (
        <SelectMonth
          month={month}
          onChange={setMonth}
          available={[month, ...rows.map((row) => row.date.slice(0, 7))]}
        />
      )}
      <AddTransaction
        planMonth={page === "plan" ? planMonth : undefined}
        onSchedule={(rule) => {
          saveRule(rule);
          openPlan(rule.date.slice(0, 7));
        }}
        onAdd={(row) => {
          addTransaction(row);
          setMonth(row.date.slice(0, 7));
        }}
      />
    </>
  );
  return (
    <>
      {editing && (
        <EditTransactionDialog
          row={editing}
          hidden={hidden}
          close={() => setEditing(null)}
          update={(fields) => {
            const message = updateTransaction(editing.id, fields);
            if (!message) setMonth(fields.date.slice(0, 7));
            return message;
          }}
          remove={() => removeTransaction(editing.id)}
        />
      )}
      {!profile && rows.length === 0 && !removed && (
        <WelcomeDialog onComplete={setProfile} openBackup={openBackup} openAuth={openAuth} />
      )}
      {backup && (
        <BackupDialog
          current={{
            profile,
            transactions: rows,
            schedules: rules,
            debts,
            goals,
          }}
          close={() => setBackup(false)}
          onRestore={onRestore}
        />
      )}
      {auth && <AuthDialog close={() => setAuth(false)} />}
      <Header
        openAuth={openAuth}
        openBackup={openBackup}
        page={page}
        navigate={(next) => {
          setShowForecast(false);
          setPage(next);
        }}
        name={profile?.name}
      />
      <main className="wrap">
        {notice && (
          <div className="between restore-notice" role="status">
            Данные импортированы
            <button onClick={() => setNotice(false)}>Закрыть</button>
          </div>
        )}
        {debtError && (
          <p role="alert">
            Изменения обязательств доступны только до перезагрузки. Проверьте
            хранилище браузера.
          </p>
        )}
        {goalError && (
          <p role="alert">
            Изменения целей доступны только до перезагрузки. Скачайте резервную
            копию.
          </p>
        )}
        {page === "analytics" ? (
          <AnalyticsPage
            {...summary}
            controls={controls}
            showForecast={showForecast}
            onViewChange={setShowForecast}
            forecast={forecast}
            onPeriod={setHorizon}
            openPlan={openPlan}
          />
        ) : page === "goals" ? (
          <GoalsPage
            goals={goals}
            {...savings}
            hidden={hidden}
            save={saveGoal}
            remove={removeGoal}
          />
        ) : page === "debts" ? (
          <DebtsPage
            installments={installments}
            reserve={reservationControls}
            rules={rules}
            saveRule={saveRule}
            removeRule={removeRule}
            projections={projections}
            hidden={hidden}
            rows={rows}
            save={saveDebt}
            remove={removeDebt}
            record={addTransaction}
            openPlan={openPlan}
          />
        ) : (
          <div className="toolbar">
            <h1>{pages[page].title}</h1>
            {controls}
          </div>
        )}
        {scheduleError && (
          <p role="alert">
            Не удалось сохранить расписание в браузере. Изменения доступны до
            обновления страницы.
          </p>
        )}
        {page === "plan" && (
          <PlanPage
            reserve={reservationControls}
            closing={monthEnd(projection, planMonth)}
            installments={installments}
            month={planMonth}
            hidden={hidden}
            rows={rows}
            rules={rules}
            saveRule={saveRule}
            removeRule={removeRule}
            onConfirm={(row) => {
              const held = reservations.find(
                (item) =>
                  item.scheduleId === row.scheduleId && item.date === row.date,
              );
              if (held) toggle(held);
              addTransaction(row);
            }}
          />
        )}
        {error && <p role="alert">{error}</p>}

        {page === "overview" && (
          <OverviewPage
            onEdit={setEditing}
            {...summary}
            forecastSummary={
              month === current && (
                <ForecastSummary
                  forecast={forecast}
                  hidden={hidden}
                  open={() => {
                    setHorizon(30);
                    setShowForecast(true);
                    setPage("analytics");
                  }}
                />
              )
            }
            savingsSummary={
              (goals.length > 0 || paymentReserve > 0) && (
                <SavingsSummary
                  {...savings}
                  hidden={hidden}
                  open={() => setPage("goals")}
                />
              )
            }
            debtSummary={
              <DebtSummary
                projections={projections}
                hidden={hidden}
                open={() => setPage("debts")}
              />
            }
            upcoming={
              month === current &&
              (rules.length > 0 || installments.length > 0) && (
                <Upcoming
                  installments={installments}
                  rules={rules}
                  rows={rows}
                  hidden={hidden}
                  open={openPlan}
                />
              )
            }
            onViewAll={() => setPage("transactions")}
          />
        )}
        {page === "transactions" && (
          <TransactionsPage
            onEdit={setEditing}
            transactions={report.transactions}
            hidden={hidden}
          />
        )}
      </main>
      {removed && (
        <div className="undo-removal" role="status">
          <span>Операция удалена</span>
          <button onClick={undoDelete}>
            <Undo2 />
            Отменить
          </button>
          <button aria-label="Закрыть уведомление" onClick={dismissRemoval}>
            <X />
          </button>
        </div>
      )}
    </>
  );
}
