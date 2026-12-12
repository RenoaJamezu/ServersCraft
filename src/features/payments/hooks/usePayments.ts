
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import { showError, showSuccess } from "../../../utils/toast";

import {
  getPaymentErrorMessage,
  type PaymentFilter,
  type PaymentItemRecord,
  type PaymentRecord,
  type PlayerRecord,
  type ServerRecord,
  type SubscriptionPaymentPeriod,
} from "../utils/paymentHelpers";

type ServerPermission = {
  permission_key: string;
};

type SubscriptionPeriodRecord = {
  payment_id: string;
  payment_item_id: string | null;
  starts_at: string;
  expires_at: string;
};

export type PaymentWithDetails = PaymentRecord & {
  subscription_period: SubscriptionPaymentPeriod | null;
  items: PaymentItemRecord[];
};

type PaymentsData = {
  server: ServerRecord;
  payments: PaymentWithDetails[];
  players: Record<string, PlayerRecord>;
  permissions: string[];
  isOwner: boolean;
};

type ReviewRequest = {
  token: object;
  key: string;
};

export function usePayments() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<PaymentFilter>("pending");
  const [search, setSearch] = useState("");
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);

  const operationContext = `${user?.id ?? ""}:${serverId ?? ""}`;
  const operationContextRef = useRef(operationContext);
  const activeReviewRef = useRef<ReviewRequest | null>(null);
  const receiptRequestRef = useRef<object | null>(null);

  operationContextRef.current = operationContext;

  const queryKey = useMemo(
    () => ["payments", user?.id, serverId] as const,
    [user?.id, serverId],
  );

  const {
    data,
    error: queryError,
    isPending,
    isFetching,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId && user?.id),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<PaymentsData> => {
      if (!serverId || !user?.id) {
        throw new Error("Server not found.");
      }

      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select("id, name, owner_user_id, currency_code")
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;

      if (!serverData) {
        throw new Error(
          "This server could not be found or you don't have access.",
        );
      }

      const isOwner = serverData.owner_user_id === user.id;
      let permissions: string[] = [];

      if (!isOwner) {
        const { data: permissionData, error: permissionError } =
          await supabase.rpc("get_server_permissions", {
            p_server_id: serverId,
          });

        if (permissionError) throw permissionError;

        permissions = ((permissionData ?? []) as ServerPermission[]).map(
          (permission) => permission.permission_key,
        );

        if (!permissions.includes("payments.view")) {
          throw new Error(
            "Your staff role does not have permission to view payments.",
          );
        }
      }

      const { data: paymentData, error: paymentError } = await supabase
        .from("server_payments")
        .select(
          "id, server_id, player_id, player_id_snapshot, player_user_id_snapshot, player_minecraft_username_snapshot, player_discord_username_snapshot, amount, monthly_fee_snapshot, months_purchased, checkout_type, offer_id, offer_name_snapshot, offer_type_snapshot, offer_price_snapshot, offer_description_snapshot, duration_type_snapshot, duration_value_snapshot, pricing_model_snapshot, pricing_input_type_snapshot, unit_price_snapshot, quantity_snapshot, unit_label_snapshot, buyer_input_snapshot, total_price_snapshot, payment_method, payment_reference, status, rejection_reason, reviewed_by, reviewed_at, created_at, updated_at, receipt_path, description",
        )
        .eq("server_id", serverId)
        .order("created_at", { ascending: false });

      if (paymentError) throw paymentError;

      const records = (paymentData ?? []) as PaymentRecord[];

      const { data: itemData, error: itemError } = await supabase
        .from("server_payment_items")
        .select(
          "id, server_id, payment_id, offer_id, offer_name_snapshot, offer_type_snapshot, offer_price_snapshot, offer_description_snapshot, duration_type_snapshot, duration_value_snapshot, pricing_model_snapshot, pricing_input_type_snapshot, unit_price_snapshot, quantity_snapshot, unit_label_snapshot, buyer_input_snapshot, total_price_snapshot, player_id_snapshot, player_user_id_snapshot, player_minecraft_username_snapshot, player_discord_username_snapshot, created_at",
        )
        .eq("server_id", serverId);

      if (itemError) throw itemError;

      const itemsByPayment = new Map<string, PaymentItemRecord[]>();

      for (const item of (itemData ?? []) as PaymentItemRecord[]) {
        const existing = itemsByPayment.get(item.payment_id) ?? [];
        existing.push(item);
        itemsByPayment.set(item.payment_id, existing);
      }

      const { data: subscriptionPeriodData, error: subscriptionPeriodError } =
        await supabase
          .from("server_subscription_periods")
          .select("payment_id, payment_item_id, starts_at, expires_at")
          .eq("server_id", serverId);

      if (subscriptionPeriodError) throw subscriptionPeriodError;

      const periodsByItem = new Map<string, SubscriptionPaymentPeriod>();
      const periodsByPayment = new Map<string, SubscriptionPaymentPeriod>();

      for (const period of (subscriptionPeriodData ??
        []) as SubscriptionPeriodRecord[]) {
        const subscriptionPeriod = {
          starts_at: period.starts_at,
          expires_at: period.expires_at,
        };

        if (period.payment_item_id) {
          periodsByItem.set(period.payment_item_id, subscriptionPeriod);
        } else {
          periodsByPayment.set(period.payment_id, subscriptionPeriod);
        }
      }

      const payments: PaymentWithDetails[] = records.map((payment) => {
        const items = (itemsByPayment.get(payment.id) ?? [])
          .map((item) => ({
            ...item,
            subscription_period: periodsByItem.get(item.id) ?? null,
          }))
          .sort((a, b) => a.created_at.localeCompare(b.created_at));

        return {
          ...payment,
          items,
          subscription_period: periodsByPayment.get(payment.id) ?? null,
        };
      });

      const playerIds = [
        ...new Set(
          records
            .map((payment) => payment.player_id)
            .filter((playerId): playerId is string => Boolean(playerId)),
        ),
      ];

      const playerMap: Record<string, PlayerRecord> = {};

      if (playerIds.length > 0) {
        const { data: playerData, error: playerError } = await supabase
          .from("players")
          .select("id, minecraft_username, discord_username")
          .eq("server_id", serverId)
          .in("id", playerIds);

        if (playerError) throw playerError;

        for (const player of (playerData ?? []) as PlayerRecord[]) {
          playerMap[player.id] = player;
        }
      }

      for (const payment of records) {
        const livePlayer = payment.player_id
          ? playerMap[payment.player_id]
          : null;

        if (livePlayer) continue;

        const minecraftUsername =
          payment.player_minecraft_username_snapshot?.trim();

        if (!minecraftUsername) continue;

        playerMap[payment.id] = {
          id: payment.player_id_snapshot ?? payment.id,
          minecraft_username: minecraftUsername,
          discord_username: payment.player_discord_username_snapshot ?? null,
        };
      }

      return {
        server: serverData as ServerRecord,
        payments,
        players: playerMap,
        permissions,
        isOwner,
      };
    },
  });

  const server = data?.server ?? null;
  const payments = data?.payments ?? [];
  const players = data?.players ?? {};

  const canViewPayments = Boolean(
    data?.isOwner || data?.permissions.includes("payments.view"),
  );

  const canApprove = Boolean(
    data?.isOwner || data?.permissions.includes("payments.approve"),
  );

  const canReject = Boolean(
    data?.isOwner || data?.permissions.includes("payments.reject"),
  );

  const canViewReceipt = canViewPayments;

  const loadPayments = useCallback(async () => {
    await refetch();
  }, [refetch]);

  useEffect(() => {
    if (!serverId || !user?.id) return;

    let active = true;

    const invalidatePayments = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`payments-page-${serverId}-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_payments",
          filter: `server_id=eq.${serverId}`,
        },
        invalidatePayments,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_payment_items",
          filter: `server_id=eq.${serverId}`,
        },
        invalidatePayments,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_subscription_periods",
          filter: `server_id=eq.${serverId}`,
        },
        invalidatePayments,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "players",
          filter: `server_id=eq.${serverId}`,
        },
        invalidatePayments,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        invalidatePayments,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Payments realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, queryKey, serverId, user?.id]);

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

  useEffect(() => {
    setBusyPaymentId(null);
    setReceiptUrl("");
    setReceiptLoadingId(null);
    setError("");
    activeReviewRef.current = null;
    receiptRequestRef.current = null;
  }, [operationContext]);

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

      const player = payment.player_id
        ? players[payment.player_id]
        : players[payment.id];

      const itemSearchValues = payment.items.flatMap((item) => [
        item.offer_name_snapshot,
        item.offer_type_snapshot,
        item.offer_description_snapshot,
        item.buyer_input_snapshot,
        item.unit_label_snapshot,
      ]);

      return [
        player?.minecraft_username,
        player?.discord_username,
        payment.player_minecraft_username_snapshot,
        payment.player_discord_username_snapshot,
        payment.payment_method,
        payment.payment_reference,
        payment.description,
        payment.rejection_reason,
        payment.offer_name_snapshot,
        payment.offer_type_snapshot,
        payment.buyer_input_snapshot,
        ...itemSearchValues,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [payments, players, filter, search]);

  const handleReview = useCallback(
    async (
      payment: PaymentRecord,
      action: "approve" | "reject",
      rejectionReason?: string,
    ): Promise<boolean> => {
      if (action === "approve" && !canApprove) {
        showError("Permission denied", "You cannot approve payments.");
        return false;
      }

      if (action === "reject" && !canReject) {
        showError("Permission denied", "You cannot reject payments.");
        return false;
      }

      const reason = rejectionReason?.trim();

      if (action === "reject") {
        if (!reason) {
          showError(
            "Rejection reason required",
            "Please provide a reason for rejecting this payment.",
          );
          return false;
        }

        if (reason.length > 500) {
          showError(
            "Rejection reason too long",
            "The rejection reason cannot exceed 500 characters.",
          );
          return false;
        }
      }

      if (activeReviewRef.current) return false;

      const requestContext = operationContext;
      const requestToken = {};
      const requestKey = `${requestContext}:${payment.id}`;

      activeReviewRef.current = {
        token: requestToken,
        key: requestKey,
      };

      setBusyPaymentId(payment.id);
      setError("");

      try {
        if (action === "approve") {
          const { error: reviewError } = await supabase.rpc(
            "approve_server_payment",
            {
              p_payment_id: payment.id,
            },
          );

          if (reviewError) throw reviewError;
        } else {
          const { error: reviewError } = await supabase.rpc(
            "reject_server_payment",
            {
              p_payment_id: payment.id,
              p_rejection_reason: reason,
            },
          );

          if (reviewError) throw reviewError;
        }

        if (operationContextRef.current !== requestContext) {
          return false;
        }

        if (action === "reject") {
          showSuccess(
            "Payment rejected",
            "The player will be notified of the rejection.",
          );
        } else {
          const successMessage =
            payment.checkout_type === "offer_checkout"
              ? "The checkout has been approved and its items have been processed."
              : payment.offer_type_snapshot === "subscription"
                ? "The player's subscription period is now active."
                : payment.offer_type_snapshot === "perk" ||
                  payment.offer_type_snapshot === "product"
                  ? "The purchase has been approved and marked as fulfilled."
                  : "The player's membership payment status has been updated.";

          showSuccess("Payment approved", successMessage);
        }

        // Refresh independently so a refresh failure cannot undo a successful review.
        void queryClient
          .invalidateQueries({ queryKey })
          .catch((refreshError: unknown) => {
            console.error("Unable to refresh payments after review:", refreshError);
          });

        return true;
      } catch (reviewError) {
        console.error("Unable to review payment:", reviewError);

        if (operationContextRef.current === requestContext) {
          showError(
            action === "approve"
              ? "Unable to approve payment"
              : "Unable to reject payment",
            getPaymentErrorMessage(reviewError),
          );
        }

        return false;
      } finally {
        if (activeReviewRef.current?.token === requestToken) {
          activeReviewRef.current = null;
        }

        if (operationContextRef.current === requestContext) {
          setBusyPaymentId(null);
        }
      }
    },
    [canApprove, canReject, operationContext, queryClient, queryKey],
  );

  const handleViewReceipt = useCallback(
    async (payment: PaymentRecord) => {
      if (!canViewReceipt) {
        showError(
          "Permission denied",
          "You don't have permission to view payment receipts.",
        );
        return;
      }

      if (!payment.receipt_path) {
        showError(
          "No receipt available",
          "This payment has no receipt attached.",
        );
        return;
      }

      const requestContext = operationContext;
      const requestToken = {};

      receiptRequestRef.current = requestToken;

      setReceiptUrl("");
      setReceiptLoadingId(payment.id);
      setError("");

      try {
        const { data: receiptData, error: receiptError } =
          await supabase.storage
            .from("payment-receipts")
            .createSignedUrl(payment.receipt_path, 60);

        if (receiptError) throw receiptError;

        if (
          operationContextRef.current === requestContext &&
          receiptRequestRef.current === requestToken
        ) {
          setReceiptUrl(receiptData.signedUrl);
        }
      } catch (receiptError) {
        console.error("Unable to open payment receipt:", receiptError);

        if (
          operationContextRef.current === requestContext &&
          receiptRequestRef.current === requestToken
        ) {
          showError(
            "Unable to open receipt",
            getPaymentErrorMessage(receiptError),
          );
        }
      } finally {
        if (
          operationContextRef.current === requestContext &&
          receiptRequestRef.current === requestToken
        ) {
          receiptRequestRef.current = null;
          setReceiptLoadingId(null);
        }
      }
    },
    [canViewReceipt, operationContext],
  );

  return {
    server,
    payments,
    players,
    filter,
    setFilter,
    search,
    setSearch,
    loading: Boolean(serverId && user?.id && isPending),
    refreshing: isFetching && !isPending,
    busyPaymentId,
    error: error || (queryError ? getPaymentErrorMessage(queryError) : ""),
    setError,
    receiptUrl,
    setReceiptUrl,
    receiptLoadingId,
    loadPayments,
    counts,
    filteredPayments,
    canViewPayments,
    canApprove,
    canReject,
    canViewReceipt,
    handleReview,
    handleViewReceipt,
  };
}
