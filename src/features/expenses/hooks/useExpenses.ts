import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";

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

type ExpensesData = {
  server: ServerInfo;
  expenses: ExpenseRecord[];
  canViewExpenses: boolean;
  canManageExpenses: boolean;
};

const EXPENSE_SELECT =
  "id, server_id, amount, date_incurred, description, notes, created_at, updated_at";

export function useExpenses() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const queryKey = useMemo(
    () => ["expenses", user?.id, serverId] as const,
    [user?.id, serverId],
  );

  const operationContext = `${user?.id ?? ""}:${serverId ?? ""}`;
  const operationContextRef = useRef(operationContext);
  const savingRef = useRef(false);
  const mutationIdRef = useRef(0);

  operationContextRef.current = operationContext;

  const {
    data,
    error: queryError,
    isPending,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId && user?.id),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ExpensesData> => {
      if (!serverId || !user?.id) {
        throw new Error("Server information is missing.");
      }

      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select("id, name, currency_code, timezone, owner_user_id")
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;

      if (!serverData) {
        throw new Error("Server not found or access denied.");
      }

      const isOwner = serverData.owner_user_id === user.id;

      let canViewExpenses = isOwner;
      let canManageExpenses = isOwner;

      if (!isOwner) {
        const { data: permissionsData, error: permissionsError } =
          await supabase.rpc("get_server_permissions", {
            p_server_id: serverId,
          });

        if (permissionsError) throw permissionsError;

        const permissionKeys = new Set(
          ((permissionsData ?? []) as { permission_key: string }[]).map(
            (permission) => permission.permission_key,
          ),
        );

        canViewExpenses = permissionKeys.has("expenses.view");
        canManageExpenses = permissionKeys.has("expenses.manage");
      }

      if (!canViewExpenses) {
        throw new Error("You don't have permission to view expenses.");
      }

      const { data: expenseData, error: expenseError } = await supabase
        .from("server_expense_entries")
        .select(EXPENSE_SELECT)
        .eq("server_id", serverId)
        .order("date_incurred", { ascending: false })
        .order("created_at", { ascending: false });

      if (expenseError) throw expenseError;

      return {
        server: serverData,
        expenses: (expenseData ?? []).map((entry) => ({
          ...entry,
          amount: Number(entry.amount),
        })) as ExpenseRecord[],
        canViewExpenses,
        canManageExpenses,
      };
    },
  });

  const server = data?.server ?? null;
  const expenses = data?.expenses ?? [];
  const canViewExpenses = data?.canViewExpenses ?? false;
  const canManageExpenses = data?.canManageExpenses ?? false;

  const loadExpenses = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const beginMutation = useCallback(() => {
    if (savingRef.current) {
      throw new Error("An expense change is already in progress.");
    }

    savingRef.current = true;
    mutationIdRef.current += 1;

    const mutationId = mutationIdRef.current;

    setSaving(true);

    return mutationId;
  }, []);

  const finishMutation = useCallback((mutationId: number) => {
    if (mutationIdRef.current !== mutationId) return;

    savingRef.current = false;
    setSaving(false);
  }, []);

  useEffect(() => {
    mutationIdRef.current += 1;
    savingRef.current = false;
    setSaving(false);
  }, [operationContext]);

  // Subscribe to expense and server changes for this workspace.
  useEffect(() => {
    if (!serverId || !user?.id) return;

    let active = true;

    const invalidateExpenses = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`expenses-page-${serverId}-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_expense_entries",
          filter: `server_id=eq.${serverId}`,
        },
        invalidateExpenses,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        invalidateExpenses,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Expenses realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, queryKey, serverId, user?.id]);

  // Refresh quietly when the user returns to this browser tab.
  useEffect(() => {
    if (!serverId || !user?.id) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [queryClient, queryKey, serverId, user?.id]);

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
      const targetServerId = serverId;
      const targetUserId = user?.id;

      if (!targetServerId) {
        throw new Error("Server information is missing.");
      }

      if (!targetUserId) {
        throw new Error("You must be logged in to save expenses.");
      }

      if (!canManageExpenses) {
        throw new Error("You don't have permission to manage expenses.");
      }

      const mutationId = beginMutation();

      try {
        const payload = {
          amount: input.amount,
          date_incurred: input.date_incurred,
          description: input.description.trim(),
          notes: input.notes?.trim() || null,
        };

        if (expenseId) {
          const { error: updateError } = await supabase
            .from("server_expense_entries")
            .update(payload)
            .eq("id", expenseId)
            .eq("server_id", targetServerId);

          if (updateError) throw updateError;
        } else {
          const { error: insertError } = await supabase
            .from("server_expense_entries")
            .insert({
              server_id: targetServerId,
              ...payload,
            });

          if (insertError) throw insertError;
        }

        await queryClient.invalidateQueries({
          queryKey: ["expenses", targetUserId, targetServerId],
        });
      } catch (saveError) {
        throw new Error(getExpenseErrorMessage(saveError));
      } finally {
        finishMutation(mutationId);
      }
    },
    [
      serverId,
      user?.id,
      canManageExpenses,
      beginMutation,
      finishMutation,
      queryClient,
    ],
  );

  const deleteExpense = useCallback(
    async (expenseId: string) => {
      const targetServerId = serverId;
      const targetUserId = user?.id;

      if (!targetServerId) {
        throw new Error("Server information is missing.");
      }

      if (!targetUserId) {
        throw new Error("You must be logged in to delete expenses.");
      }

      if (!canManageExpenses) {
        throw new Error("You don't have permission to manage expenses.");
      }

      const mutationId = beginMutation();

      try {
        const { error: deleteError } = await supabase
          .from("server_expense_entries")
          .delete()
          .eq("id", expenseId)
          .eq("server_id", targetServerId);

        if (deleteError) throw deleteError;

        await queryClient.invalidateQueries({
          queryKey: ["expenses", targetUserId, targetServerId],
        });
      } catch (deleteError) {
        throw new Error(getExpenseErrorMessage(deleteError));
      } finally {
        finishMutation(mutationId);
      }
    },
    [
      serverId,
      user?.id,
      canManageExpenses,
      beginMutation,
      finishMutation,
      queryClient,
    ],
  );

  return {
    server,
    expenses,
    filteredExpenses,
    stats,
    loading: Boolean(serverId && user?.id && isPending),
    saving,
    error: queryError ? getExpenseErrorMessage(queryError) : null,
    search,
    setSearch,
    refresh: loadExpenses,
    saveExpense,
    deleteExpense,
    canViewExpenses,
    canManageExpenses,
    isOwner: Boolean(server && server.owner_user_id === user?.id),
  };
}
