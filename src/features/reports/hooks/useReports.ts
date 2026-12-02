import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

const PAGE_SIZE = 1000;
const PAYMENT_SELECT = "id, amount, status, reviewed_at";

async function fetchAllPages<T>(
  fetchPage: (
    from: number,
    to: number,
  ) => Promise<{
    data: T[] | null;
    error: { message: string } | null;
  }>,
): Promise<T[]> {
  const allRecords: T[] = [];
  let from = 0;

  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await fetchPage(from, to);

    if (error) throw error;

    const page = data ?? [];
    allRecords.push(...page);

    if (page.length < PAGE_SIZE) break;

    from += PAGE_SIZE;
  }

  return allRecords;
}

export function useReports() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();

  const requestIdRef = useRef(0);

  const [server, setServer] = useState<ServerInfo | null>(null);
  const [records, setRecords] = useState<ReportRecord[]>([]);
  const [period, setPeriod] = useState<ReportPeriod>("this_year");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isCurrentRequest = () => requestId === requestIdRef.current;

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

      const timezone = serverData.timezone || "Asia/Manila";

      // Validate the timezone even when there are no payment records.
      getDateInTimezone(new Date(), timezone);

      const [paymentData, incomeData, expenseData] = await Promise.all([
        fetchAllPages(async (from, to) => {
          const { data, error } = await supabase
            .from("server_payments")
            .select(PAYMENT_SELECT)
            .eq("server_id", serverId)
            .eq("status", "approved")
            .order("id", { ascending: true })
            .range(from, to);

          return { data, error };
        }),

        fetchAllPages(async (from, to) => {
          const { data, error } = await supabase
            .from("server_income_entries")
            .select("id, amount, date_received, description")
            .eq("server_id", serverId)
            .order("id", { ascending: true })
            .range(from, to);

          return { data, error };
        }),

        fetchAllPages(async (from, to) => {
          const { data, error } = await supabase
            .from("server_expense_entries")
            .select("id, amount, date_incurred, description")
            .eq("server_id", serverId)
            .order("id", { ascending: true })
            .range(from, to);

          return { data, error };
        }),
      ]);

      if (!isCurrentRequest()) return;

      const paymentRecords: ReportRecord[] = paymentData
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

      const incomeRecords: ReportRecord[] = incomeData.map((income) => ({
        id: income.id,
        type: "manual_income",
        amount: Number(income.amount),
        date: income.date_received,
        description: income.description,
      }));

      const expenseRecords: ReportRecord[] = expenseData.map((expense) => ({
        id: expense.id,
        type: "expense",
        amount: Number(expense.amount),
        date: expense.date_incurred,
        description: expense.description,
      }));

      const allRecords = [
        ...paymentRecords,
        ...incomeRecords,
        ...expenseRecords,
      ].sort((a, b) => b.date.localeCompare(a.date));

      setServer(serverData);
      setRecords(allRecords);
    } catch (loadError) {
      if (!isCurrentRequest()) return;

      console.error("Unable to load reports:", loadError);
      setServer(null);
      setRecords([]);
      setError(getErrorMessage(loadError));
    } finally {
      if (isCurrentRequest()) {
        setLoading(false);
      }
    }
  }, [serverId, user?.id]);

  useEffect(() => {
    void loadReports();

    return () => {
      requestIdRef.current += 1;
    };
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
    refresh: loadReports,
  };
}
