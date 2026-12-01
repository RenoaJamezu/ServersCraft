import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import {
  getPaymentErrorMessage,
  formatPaymentMoney,
  type PaymentFilter,
  type PaymentRecord,
  type PlayerRecord,
  type ServerRecord,
} from "../utils/paymentHelpers";

export function usePayments() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();

  const [server, setServer] = useState<ServerRecord | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [players, setPlayers] = useState<Record<string, PlayerRecord>>({});
  const [filter, setFilter] = useState<PaymentFilter>("pending");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);

  const loadPayments = useCallback(
    async (showRefresh = false) => {
      if (!serverId || !user?.id) {
        setLoading(false);
        return;
      }

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const { data: serverData, error: serverError } = await supabase
          .from("servers")
          .select("id, name, owner_user_id, currency_code")
          .eq("id", serverId)
          .maybeSingle();

        if (serverError) throw serverError;

        if (!serverData || serverData.owner_user_id !== user.id) {
          setServer(null);
          setPayments([]);
          setPlayers({});
          setError("Only the server owner can access payment records.");
          return;
        }

        setServer(serverData as ServerRecord);

        const { data: paymentData, error: paymentError } = await supabase
          .from("server_payments")
          .select(
            "id, server_id, player_id, amount, monthly_fee_snapshot, months_purchased, payment_method, payment_reference, status, reviewed_by, reviewed_at, created_at, updated_at, receipt_path, description",
          )
          .eq("server_id", serverId)
          .order("created_at", { ascending: false });

        if (paymentError) throw paymentError;

        const records = (paymentData ?? []) as PaymentRecord[];
        setPayments(records);

        const playerIds = [
          ...new Set(records.map((payment) => payment.player_id)),
        ];

        if (playerIds.length === 0) {
          setPlayers({});
          return;
        }

        const { data: playerData, error: playerError } = await supabase
          .from("players")
          .select("id, minecraft_username, discord_username")
          .in("id", playerIds);

        if (playerError) throw playerError;

        const playerMap: Record<string, PlayerRecord> = {};

        for (const player of (playerData ?? []) as PlayerRecord[]) {
          playerMap[player.id] = player;
        }

        setPlayers(playerMap);
      } catch (loadError) {
        console.error("Unable to load payments:", loadError);
        setError(getPaymentErrorMessage(loadError));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [serverId, user?.id],
  );

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const counts = useMemo(
    () => ({
      all: payments.length,
      pending: payments.filter((payment) => payment.status === "pending")
        .length,
      approved: payments.filter((payment) => payment.status === "approved")
        .length,
      rejected: payments.filter((payment) => payment.status === "rejected")
        .length,
    }),
    [payments],
  );

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((payment) => {
      if (filter !== "all" && payment.status !== filter) return false;

      if (!query) return true;

      const player = players[payment.player_id];

      return [
        player?.minecraft_username,
        player?.discord_username,
        payment.payment_method,
        payment.payment_reference,
        payment.description,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [payments, players, filter, search]);

  async function handleReview(
    payment: PaymentRecord,
    action: "approve" | "reject",
  ) {
    const actionLabel = action === "approve" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} this payment of ${formatPaymentMoney(
        Number(payment.amount),
        server?.currency_code || "PHP",
      )}?`,
    );

    if (!confirmed) return;

    setBusyPaymentId(payment.id);
    setError("");
    setSuccess("");

    try {
      const rpcName =
        action === "approve"
          ? "approve_server_payment"
          : "reject_server_payment";

      const { error: reviewError } = await supabase.rpc(rpcName, {
        p_payment_id: payment.id,
      });

      if (reviewError) throw reviewError;

      setSuccess(
        action === "approve"
          ? "Payment approved successfully."
          : "Payment rejected successfully.",
      );

      await loadPayments(true);
    } catch (reviewError) {
      console.error("Unable to review payment:", reviewError);
      setError(getPaymentErrorMessage(reviewError));
    } finally {
      setBusyPaymentId(null);
    }
  }

  async function handleViewReceipt(payment: PaymentRecord) {
    if (!payment.receipt_path) {
      setError("This payment has no receipt attached.");
      return;
    }

    setReceiptUrl("");
    setReceiptLoadingId(payment.id);
    setError("");

    try {
      const { data, error: receiptError } = await supabase.storage
        .from("payment-receipts")
        .createSignedUrl(payment.receipt_path, 60);

      if (receiptError) throw receiptError;

      setReceiptUrl(data.signedUrl);
    } catch (receiptError) {
      console.error("Unable to open payment receipt:", receiptError);
      setError(getPaymentErrorMessage(receiptError));
    } finally {
      setReceiptLoadingId(null);
    }
  }

  return {
    server,
    payments,
    players,
    filter,
    setFilter,
    search,
    setSearch,
    loading,
    refreshing,
    busyPaymentId,
    error,
    setError,
    success,
    setSuccess,
    receiptUrl,
    setReceiptUrl,
    receiptLoadingId,
    loadPayments,
    counts,
    filteredPayments,
    handleReview,
    handleViewReceipt,
  };
}
