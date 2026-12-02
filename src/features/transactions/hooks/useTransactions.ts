import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../../utils/supabase";
import { useAuth } from "../../../contexts/AuthContext";
import {
  getErrorMessage,
  type ManualIncomeRecord,
  type PaymentStatus,
  type PlayerPaymentRecord,
  type TransactionFilter,
  type TransactionRecord,
  type TransactionStats,
} from "../utils/transactionHelpers";

type ServerInfo = {
  id: string;
  name: string;
  owner_user_id: string;
  currency_code: string;
  timezone: string;
};

type ServerPermission = {
  permission_key: string;
};

type ManualIncomeInput = {
  amount: number;
  date_received: string;
  description: string;
  notes: string | null;
};

type PlayerInfo = {
  id: string;
  minecraft_username: string;
};

type TransactionsData = {
  server: ServerInfo;
  payments: PlayerPaymentRecord[];
  manualIncome: ManualIncomeRecord[];
  canViewPayments: boolean;
  canViewIncome: boolean;
  canManageIncome: boolean;
};

const PAYMENT_SELECT =
  "id, server_id, player_id, amount, monthly_fee_snapshot, months_purchased, payment_method, status, description, receipt_path, created_at, reviewed_at";

export function useTransactions() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [saving, setSaving] = useState(false);

  const [transactionFilter, setTransactionFilter] =
    useState<TransactionFilter>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | PaymentStatus>(
    "all",
  );
  const [search, setSearch] = useState("");

  const queryKey = ["transactions", user?.id, serverId] as const;

  const {
    data,
    error: queryError,
    isPending,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId && user?.id),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<TransactionsData> => {
      if (!serverId || !user?.id) {
        throw new Error("Server not found.");
      }

      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select("id, name, owner_user_id, currency_code, timezone")
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;

      if (!serverData) {
        throw new Error("Server not found or you do not have access.");
      }

      const isServerOwner = serverData.owner_user_id === user.id;

      let canViewPayments = isServerOwner;
      let canViewIncome = isServerOwner;
      let canManageIncome = isServerOwner;

      if (!isServerOwner) {
        const { data: permissionData, error: permissionError } =
          await supabase.rpc("get_server_permissions", {
            p_server_id: serverId,
          });

        if (permissionError) throw permissionError;

        const permissionKeys = new Set(
          ((permissionData ?? []) as ServerPermission[]).map(
            (permission) => permission.permission_key,
          ),
        );

        canViewPayments = permissionKeys.has("payments.view");
        canViewIncome = permissionKeys.has("income.view");
        canManageIncome = permissionKeys.has("income.manage");
      }

      if (!canViewPayments && !canViewIncome) {
        throw new Error("You do not have permission to view transactions.");
      }

      let paymentRows: PlayerPaymentRecord[] = [];
      let incomeRows: ManualIncomeRecord[] = [];

      if (canViewPayments) {
        const { data: paymentData, error: paymentError } = await supabase
          .from("server_payments")
          .select(PAYMENT_SELECT)
          .eq("server_id", serverId)
          .order("created_at", { ascending: false });

        if (paymentError) throw paymentError;

        const rows = paymentData ?? [];
        const playerIds = [
          ...new Set(rows.map((payment) => payment.player_id)),
        ];

        let playerMap = new Map<string, string>();

        if (playerIds.length > 0) {
          const { data: playerData, error: playerError } = await supabase
            .from("players")
            .select("id, minecraft_username")
            .eq("server_id", serverId)
            .in("id", playerIds);

          if (playerError) throw playerError;

          playerMap = new Map(
            (playerData ?? []).map((player: PlayerInfo) => [
              player.id,
              player.minecraft_username,
            ]),
          );
        }

        paymentRows = rows.map((payment) => ({
          ...payment,
          amount: Number(payment.amount),
          monthly_fee_snapshot: Number(payment.monthly_fee_snapshot),
          months_purchased: Number(payment.months_purchased),
          status: payment.status as PaymentStatus,
          player_username: playerMap.get(payment.player_id) ?? "Unknown player",
        }));
      }

      if (canViewIncome) {
        const { data: incomeData, error: incomeError } = await supabase
          .from("server_income_entries")
          .select(
            "id, server_id, amount, date_received, description, notes, created_at, updated_at",
          )
          .eq("server_id", serverId)
          .order("date_received", { ascending: false })
          .order("created_at", { ascending: false });

        if (incomeError) throw incomeError;

        incomeRows = (incomeData ?? []).map((income) => ({
          ...income,
          amount: Number(income.amount),
        }));
      }

      return {
        server: serverData,
        payments: paymentRows,
        manualIncome: incomeRows,
        canViewPayments,
        canViewIncome,
        canManageIncome,
      };
    },
  });

  const server = data?.server ?? null;
  const payments = data?.payments ?? [];
  const manualIncome = data?.manualIncome ?? [];

  const isOwner = Boolean(user?.id && server?.owner_user_id === user.id);
  const canViewPayments = data?.canViewPayments ?? false;
  const canViewIncome = data?.canViewIncome ?? false;
  const canManageIncome = data?.canManageIncome ?? false;

  const loadTransactions = useCallback(async () => {
    await refetch();
  }, [refetch]);

  // Keep transaction data synchronized with database changes.
  useEffect(() => {
    if (!serverId || !user?.id) return;

    let active = true;

    const invalidateTransactions = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`transactions-page-${serverId}-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_payments",
          filter: `server_id=eq.${serverId}`,
        },
        invalidateTransactions,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_income_entries",
          filter: `server_id=eq.${serverId}`,
        },
        invalidateTransactions,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "players",
          filter: `server_id=eq.${serverId}`,
        },
        invalidateTransactions,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        invalidateTransactions,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Transactions realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, serverId, user?.id]);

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
  }, [queryClient, serverId, user?.id]);

  const transactions = useMemo<TransactionRecord[]>(() => {
    const paymentTransactions: TransactionRecord[] = payments.map(
      (payment) => ({
        id: payment.id,
        type: "player_payment",
        amount: payment.amount,
        date: payment.reviewed_at ?? payment.created_at,
        description: payment.description?.trim() || "Player membership payment",
        status: payment.status,
        player_username: payment.player_username,
        payment_method: payment.payment_method,
        months_purchased: payment.months_purchased,
      }),
    );

    const incomeTransactions: TransactionRecord[] = manualIncome.map(
      (income) => ({
        id: income.id,
        type: "manual_income",
        amount: income.amount,
        date: `${income.date_received}T12:00:00`,
        description: income.description,
        status: "recorded",
        notes: income.notes,
      }),
    );

    return [...paymentTransactions, ...incomeTransactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [payments, manualIncome]);

  const filteredTransactions = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      if (
        transactionFilter !== "all" &&
        transaction.type !== transactionFilter
      ) {
        return false;
      }

      if (
        transaction.type === "player_payment" &&
        statusFilter !== "all" &&
        transaction.status !== statusFilter
      ) {
        return false;
      }

      if (transaction.type === "manual_income" && statusFilter !== "all") {
        return false;
      }

      if (!normalizedSearch) return true;

      return [
        transaction.description,
        transaction.player_username ?? "",
        transaction.payment_method ?? "",
        transaction.notes ?? "",
      ].some((value) => value.toLowerCase().includes(normalizedSearch));
    });
  }, [transactions, transactionFilter, statusFilter, search]);

  const stats = useMemo<TransactionStats>(() => {
    const approvedPayments = payments.filter(
      (payment) => payment.status === "approved",
    );

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const monthlyApprovedTotal = approvedPayments.reduce((total, payment) => {
      if (!payment.reviewed_at) return total;

      const date = new Date(payment.reviewed_at);

      if (
        date.getFullYear() !== currentYear ||
        date.getMonth() !== currentMonth
      ) {
        return total;
      }

      return total + payment.amount;
    }, 0);

    const monthlyManualTotal = manualIncome.reduce((total, income) => {
      const [year, month] = income.date_received.split("-").map(Number);

      if (year !== currentYear || month - 1 !== currentMonth) {
        return total;
      }

      return total + income.amount;
    }, 0);

    const approvedTotal = approvedPayments.reduce(
      (total, payment) => total + payment.amount,
      0,
    );

    const manualTotal = manualIncome.reduce(
      (total, income) => total + income.amount,
      0,
    );

    return {
      totalIncome: approvedTotal + manualTotal,
      monthlyIncome: monthlyApprovedTotal + monthlyManualTotal,
      approvedPayments: approvedPayments.length,
      pendingPayments: payments.filter(
        (payment) => payment.status === "pending",
      ).length,
      manualIncomeCount: manualIncome.length,
    };
  }, [payments, manualIncome]);

  const saveManualIncome = useCallback(
    async (input: ManualIncomeInput, entryId?: string) => {
      if (!serverId || !canManageIncome) {
        throw new Error("You do not have permission to manage manual income.");
      }

      setSaving(true);

      try {
        const payload = {
          amount: input.amount,
          date_received: input.date_received,
          description: input.description.trim(),
          notes: input.notes?.trim() || null,
        };

        if (entryId) {
          const { error: updateError } = await supabase
            .from("server_income_entries")
            .update(payload)
            .eq("id", entryId)
            .eq("server_id", serverId);

          if (updateError) throw updateError;
        } else {
          const { error: insertError } = await supabase
            .from("server_income_entries")
            .insert({
              server_id: serverId,
              ...payload,
            });

          if (insertError) throw insertError;
        }

        await queryClient.invalidateQueries({ queryKey });
        await loadTransactions();
      } catch (saveError) {
        throw new Error(getErrorMessage(saveError));
      } finally {
        setSaving(false);
      }
    },
    [serverId, canManageIncome, queryClient, queryKey, loadTransactions],
  );

  const deleteManualIncome = useCallback(
    async (entryId: string) => {
      if (!serverId || !canManageIncome) {
        throw new Error("You do not have permission to delete manual income.");
      }

      setSaving(true);

      try {
        const { error: deleteError } = await supabase
          .from("server_income_entries")
          .delete()
          .eq("id", entryId)
          .eq("server_id", serverId);

        if (deleteError) throw deleteError;

        await queryClient.invalidateQueries({ queryKey });
        await loadTransactions();
      } catch (deleteError) {
        throw new Error(getErrorMessage(deleteError));
      } finally {
        setSaving(false);
      }
    },
    [serverId, canManageIncome, queryClient, queryKey, loadTransactions],
  );

  return {
    server,
    payments,
    manualIncome,
    transactions,
    filteredTransactions,
    stats,
    loading: Boolean(serverId && user?.id && isPending),
    error: queryError ? getErrorMessage(queryError) : null,
    saving,
    isOwner,
    canViewPayments,
    canViewIncome,
    canManageIncome,
    transactionFilter,
    setTransactionFilter,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    refresh: loadTransactions,
    saveManualIncome,
    deleteManualIncome,
  };
}
