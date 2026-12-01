import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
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

const PAYMENT_SELECT =
  "id, server_id, player_id, amount, monthly_fee_snapshot, months_purchased, payment_method, status, description, receipt_path, created_at, reviewed_at";

export function useTransactions() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();

  const [server, setServer] = useState<ServerInfo | null>(null);
  const [payments, setPayments] = useState<PlayerPaymentRecord[]>([]);
  const [manualIncome, setManualIncome] = useState<ManualIncomeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [transactionFilter, setTransactionFilter] =
    useState<TransactionFilter>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | PaymentStatus>(
    "all",
  );
  const [search, setSearch] = useState("");

  const isOwner = Boolean(user?.id && server?.owner_user_id === user.id);

  const loadTransactions = useCallback(async () => {
    if (!serverId) {
      setError("Server not found.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [
        { data: serverData, error: serverError },
        { data: paymentData, error: paymentError },
        { data: incomeData, error: incomeError },
      ] = await Promise.all([
        supabase
          .from("servers")
          .select("id, name, owner_user_id, currency_code, timezone")
          .eq("id", serverId)
          .maybeSingle(),

        supabase
          .from("server_payments")
          .select(PAYMENT_SELECT)
          .eq("server_id", serverId)
          .order("created_at", { ascending: false }),

        supabase
          .from("server_income_entries")
          .select(
            "id, server_id, amount, date_received, description, notes, created_at, updated_at",
          )
          .eq("server_id", serverId)
          .order("date_received", { ascending: false })
          .order("created_at", { ascending: false }),
      ]);

      if (serverError) throw serverError;
      if (paymentError) throw paymentError;
      if (incomeError) throw incomeError;

      if (!serverData) {
        throw new Error("Server not found or you do not have access.");
      }

      if (serverData.owner_user_id !== user?.id) {
        throw new Error("Only the server owner can access transactions.");
      }

      const paymentRows = paymentData ?? [];
      const playerIds = [
        ...new Set(paymentRows.map((payment) => payment.player_id)),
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

      const mappedPayments: PlayerPaymentRecord[] = paymentRows.map(
        (payment) => ({
          ...payment,
          amount: Number(payment.amount),
          monthly_fee_snapshot: Number(payment.monthly_fee_snapshot),
          months_purchased: Number(payment.months_purchased),
          status: payment.status as PaymentStatus,
          player_username: playerMap.get(payment.player_id) ?? "Unknown player",
        }),
      );

      const mappedIncome: ManualIncomeRecord[] = (incomeData ?? []).map(
        (income) => ({
          ...income,
          amount: Number(income.amount),
        }),
      );

      setServer(serverData);
      setPayments(mappedPayments);
      setManualIncome(mappedIncome);
    } catch (loadError) {
      console.error("Unable to load transactions:", loadError);
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [serverId, user?.id]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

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
      if (!serverId || !isOwner) {
        throw new Error("Only the server owner can manage manual income.");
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

        await loadTransactions();
      } catch (saveError) {
        throw new Error(getErrorMessage(saveError));
      } finally {
        setSaving(false);
      }
    },
    [serverId, isOwner, loadTransactions],
  );

  const deleteManualIncome = useCallback(
    async (entryId: string) => {
      if (!serverId || !isOwner) {
        throw new Error("Only the server owner can delete manual income.");
      }

      setSaving(true);

      try {
        const { error: deleteError } = await supabase
          .from("server_income_entries")
          .delete()
          .eq("id", entryId)
          .eq("server_id", serverId);

        if (deleteError) throw deleteError;

        await loadTransactions();
      } catch (deleteError) {
        throw new Error(getErrorMessage(deleteError));
      } finally {
        setSaving(false);
      }
    },
    [serverId, isOwner, loadTransactions],
  );

  return {
    server,
    payments,
    manualIncome,
    transactions,
    filteredTransactions,
    stats,
    loading,
    error,
    saving,
    isOwner,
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
