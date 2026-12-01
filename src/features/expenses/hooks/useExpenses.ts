import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import {
  getExpenseErrorMessage,
  type ExpenseRecord,
  type ExpenseStats,
} from "../utils/expenseHelpers";

type ServerInfo = {
  id: string;
  name: string;
  currency_code: string;
  timezone: string;
  owner_user_id: string;
};

type ExpenseInput = {
  amount: number;
  date_incurred: string;
  description: string;
  notes: string | null;
};

const EXPENSE_SELECT =
  "id, server_id, amount, date_incurred, description, notes, created_at, updated_at";

export function useExpenses() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();

  const [server, setServer] = useState<ServerInfo | null>(null);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const loadExpenses = useCallback(async () => {
    if (!serverId) {
      setError("Server information is missing.");
      setServer(null);
      setExpenses([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select("id, name, currency_code, timezone, owner_user_id")
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;

      if (!serverData) {
        throw new Error("Server not found or access denied.");
      }

      if (serverData.owner_user_id !== user?.id) {
        setServer(null);
        setExpenses([]);
        throw new Error("Only the server owner can access expenses.");
      }

      const { data: expenseData, error: expenseError } = await supabase
        .from("server_expense_entries")
        .select(EXPENSE_SELECT)
        .eq("server_id", serverId)
        .order("date_incurred", { ascending: false })
        .order("created_at", { ascending: false });

      if (expenseError) throw expenseError;

      setServer(serverData);
      setExpenses(
        (expenseData ?? []).map((entry) => ({
          ...entry,
          amount: Number(entry.amount),
        })) as ExpenseRecord[],
      );
    } catch (loadError) {
      setServer(null);
      setExpenses([]);
      setError(getExpenseErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [serverId, user?.id]);

  useEffect(() => {
    void loadExpenses();
  }, [loadExpenses]);

  const stats = useMemo<ExpenseStats>(() => {
    const now = new Date();
    const currentYear = now.toLocaleDateString("en-CA", {
      timeZone: server?.timezone ?? "Asia/Manila",
      year: "numeric",
    });
    const currentMonth = now.toLocaleDateString("en-CA", {
      timeZone: server?.timezone ?? "Asia/Manila",
      month: "2-digit",
    });

    const totalExpenses = expenses.reduce(
      (total, expense) => total + expense.amount,
      0,
    );

    const monthlyExpenses = expenses
      .filter((expense) => {
        const date = expense.date_incurred.slice(0, 10);
        return date.startsWith(`${currentYear}-${currentMonth}`);
      })
      .reduce((total, expense) => total + expense.amount, 0);

    return {
      totalExpenses,
      monthlyExpenses,
      expenseCount: expenses.length,
    };
  }, [expenses, server?.timezone]);

  const filteredExpenses = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) return expenses;

    return expenses.filter((expense) => {
      return (
        expense.description.toLowerCase().includes(normalizedSearch) ||
        expense.notes?.toLowerCase().includes(normalizedSearch) ||
        expense.amount.toString().includes(normalizedSearch)
      );
    });
  }, [expenses, search]);

  const saveExpense = useCallback(
    async (input: ExpenseInput, expenseId?: string) => {
      if (!serverId) {
        throw new Error("Server information is missing.");
      }

      if (!user?.id) {
        throw new Error("You must be logged in to save expenses.");
      }

      setSaving(true);

      try {
        if (expenseId) {
          const { error: updateError } = await supabase
            .from("server_expense_entries")
            .update({
              amount: input.amount,
              date_incurred: input.date_incurred,
              description: input.description.trim(),
              notes: input.notes?.trim() || null,
            })
            .eq("id", expenseId)
            .eq("server_id", serverId);

          if (updateError) throw updateError;
        } else {
          const { error: insertError } = await supabase
            .from("server_expense_entries")
            .insert({
              server_id: serverId,
              amount: input.amount,
              date_incurred: input.date_incurred,
              description: input.description.trim(),
              notes: input.notes?.trim() || null,
            });

          if (insertError) throw insertError;
        }

        await loadExpenses();
      } finally {
        setSaving(false);
      }
    },
    [serverId, user?.id, loadExpenses],
  );

  const deleteExpense = useCallback(
    async (expenseId: string) => {
      if (!serverId) {
        throw new Error("Server information is missing.");
      }

      setSaving(true);

      try {
        const { error: deleteError } = await supabase
          .from("server_expense_entries")
          .delete()
          .eq("id", expenseId)
          .eq("server_id", serverId);

        if (deleteError) throw deleteError;

        await loadExpenses();
      } finally {
        setSaving(false);
      }
    },
    [serverId, loadExpenses],
  );

  return {
    server,
    expenses,
    filteredExpenses,
    stats,
    loading,
    saving,
    error,
    search,
    setSearch,
    refresh: loadExpenses,
    saveExpense,
    deleteExpense,
    isOwner: Boolean(server && server.owner_user_id === user?.id),
  };
}
