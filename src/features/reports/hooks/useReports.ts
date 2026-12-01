import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import {
  getDateInTimezone,
  getDateRange,
  getErrorMessage,
  isDateInRange,
  type MonthlyReport,
  type ReportPeriod,
  type ReportRecord,
  type ReportSummary,
} from "../utils/reportHelpers";

type ServerInfo = {
  id: string;
  name: string;
  owner_user_id: string;
  currency_code: string;
  timezone: string;
};

const PAYMENT_SELECT = "id, amount, status, reviewed_at";

export function useReports() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();

  const [server, setServer] = useState<ServerInfo | null>(null);
  const [records, setRecords] = useState<ReportRecord[]>([]);
  const [period, setPeriod] = useState<ReportPeriod>("this_year");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isOwner = Boolean(
    server && user?.id && server.owner_user_id === user.id,
  );

  const loadReports = useCallback(async () => {
    if (!serverId) {
      setServer(null);
      setRecords([]);
      setError("Server information is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select("id, name, owner_user_id, currency_code, timezone")
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;

      if (!serverData) {
        throw new Error("Server not found or access denied.");
      }

      if (serverData.owner_user_id !== user?.id) {
        throw new Error("Only the server owner can access reports.");
      }

      const [
        { data: paymentData, error: paymentError },
        { data: incomeData, error: incomeError },
        { data: expenseData, error: expenseError },
      ] = await Promise.all([
        supabase
          .from("server_payments")
          .select(PAYMENT_SELECT)
          .eq("server_id", serverId)
          .eq("status", "approved"),

        supabase
          .from("server_income_entries")
          .select("id, amount, date_received, description")
          .eq("server_id", serverId),

        supabase
          .from("server_expense_entries")
          .select("id, amount, date_incurred, description")
          .eq("server_id", serverId),
      ]);

      if (paymentError) throw paymentError;
      if (incomeError) throw incomeError;
      if (expenseError) throw expenseError;

      const timezone = serverData.timezone || "Asia/Manila";

      const paymentRecords: ReportRecord[] = (paymentData ?? [])
        .filter((payment) => Boolean(payment.reviewed_at))
        .map((payment) => ({
          id: payment.id,
          type: "player_payment",
          amount: Number(payment.amount),
          date: getDateInTimezone(
            new Date(payment.reviewed_at as string),
            timezone,
          ),
          description: "Player membership payment",
        }));

      const incomeRecords: ReportRecord[] = (incomeData ?? []).map(
        (income) => ({
          id: income.id,
          type: "manual_income",
          amount: Number(income.amount),
          date: income.date_received,
          description: income.description,
        }),
      );

      const expenseRecords: ReportRecord[] = (expenseData ?? []).map(
        (expense) => ({
          id: expense.id,
          type: "expense",
          amount: Number(expense.amount),
          date: expense.date_incurred,
          description: expense.description,
        }),
      );

      const allRecords = [
        ...paymentRecords,
        ...incomeRecords,
        ...expenseRecords,
      ].sort((a, b) => b.date.localeCompare(a.date));

      setServer(serverData);
      setRecords(allRecords);
    } catch (loadError) {
      console.error("Unable to load reports:", loadError);
      setServer(null);
      setRecords([]);
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [serverId, user?.id]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const dateRange = useMemo(
    () => getDateRange(period, server?.timezone ?? "Asia/Manila"),
    [period, server?.timezone],
  );

  const filteredRecords = useMemo(
    () => records.filter((record) => isDateInRange(record.date, dateRange)),
    [records, dateRange],
  );

  const summary = useMemo<ReportSummary>(() => {
    const playerPayments = filteredRecords.filter(
      (record) => record.type === "player_payment",
    );

    const manualIncomeRecords = filteredRecords.filter(
      (record) => record.type === "manual_income",
    );

    const expenseRecords = filteredRecords.filter(
      (record) => record.type === "expense",
    );

    const playerPaymentIncome = playerPayments.reduce(
      (total, record) => total + record.amount,
      0,
    );

    const manualIncome = manualIncomeRecords.reduce(
      (total, record) => total + record.amount,
      0,
    );

    const totalExpenses = expenseRecords.reduce(
      (total, record) => total + record.amount,
      0,
    );

    const totalIncome = playerPaymentIncome + manualIncome;

    return {
      totalIncome,
      playerPaymentIncome,
      manualIncome,
      totalExpenses,
      netProfit: totalIncome - totalExpenses,
      approvedPaymentCount: playerPayments.length,
      manualIncomeCount: manualIncomeRecords.length,
      expenseCount: expenseRecords.length,
    };
  }, [filteredRecords]);

  const monthlyReports = useMemo<MonthlyReport[]>(() => {
    const monthlyMap = new Map<string, MonthlyReport>();

    filteredRecords.forEach((record) => {
      const month = record.date.slice(0, 7);

      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, {
          month,
          income: 0,
          expenses: 0,
          profit: 0,
        });
      }

      const report = monthlyMap.get(month);

      if (!report) return;

      if (record.type === "expense") {
        report.expenses += record.amount;
      } else {
        report.income += record.amount;
      }

      report.profit = report.income - report.expenses;
    });

    return Array.from(monthlyMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month),
    );
  }, [filteredRecords]);

  return {
    server,
    records: filteredRecords,
    summary,
    monthlyReports,
    period,
    setPeriod,
    loading,
    error,
    isOwner,
    refresh: loadReports,
  };
}
