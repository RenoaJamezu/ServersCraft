import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import {
  MAX_RECEIPT_SIZE,
  RECEIPT_TYPES,
  type MembershipPayment,
  type PlayerMembership,
  type ServerMembershipInfo,
} from "../utils/membershipHelpers";

export type ServerPaymentMethod = {
  id: string;
  name: string;
  account_name: string | null;
  account_number: string | null;
  payment_link: string | null;
  instructions: string | null;
  is_enabled: boolean;
  sort_order: number;
};

type MembershipData = {
  player: PlayerMembership | null;
  server: ServerMembershipInfo | null;
  payments: MembershipPayment[];
  paymentMethods: ServerPaymentMethod[];
};

export function useMembership(serverId: string | undefined) {
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();

  const [months, setMonths] = useState("1");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [description, setDescription] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptError, setReceiptError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [receiptUrls, setReceiptUrls] = useState<Record<string, string>>({});
  const [openingReceipt, setOpeningReceipt] = useState<string | null>(null);

  const queryKey = ["membership", userId, serverId] as const;

  const {
    data,
    isPending,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId && userId),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<MembershipData> => {
      if (!serverId || !userId) {
        throw new Error("Unable to identify your account or server.");
      }

      const { data: playerData, error: playerError } = await supabase
        .from("players")
        .select(
          "id, minecraft_username, status, payment_status, game_access_status, membership_started_at, paid_through",
        )
        .eq("server_id", serverId)
        .eq("user_id", userId)
        .maybeSingle();

      if (playerError) throw playerError;

      if (!playerData) {
        return {
          player: null,
          server: null,
          payments: [],
          paymentMethods: [],
        };
      }

      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select("name, monthly_fee, currency_code, timezone, payment_enabled")
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;
      if (!serverData) throw new Error("Unable to load server information.");

      const { data: paymentData, error: paymentError } = await supabase
        .from("server_payments")
        .select(
          "id, amount, payment_method, payment_reference, description, receipt_path, status, created_at, reviewed_at",
        )
        .eq("server_id", serverId)
        .eq("player_id", playerData.id)
        .order("created_at", { ascending: false });

      if (paymentError) throw paymentError;

      const { data: methodData, error: methodError } = await supabase
        .from("server_payment_methods")
        .select(
          "id, name, account_name, account_number, payment_link, instructions, is_enabled, sort_order",
        )
        .eq("server_id", serverId)
        .eq("is_enabled", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (methodError) throw methodError;

      return {
        player: playerData as PlayerMembership,
        server: serverData as ServerMembershipInfo,
        payments: (paymentData ?? []) as MembershipPayment[],
        paymentMethods: (methodData ?? []) as ServerPaymentMethod[],
      };
    },
  });

  const player = data?.player ?? null;
  const server = data?.server ?? null;
  const payments = data?.payments ?? [];
  const paymentMethods = data?.paymentMethods ?? [];

  // Clear the temporary success message once the submitted payment
  // is confirmed as pending by the refreshed payment records.
  // The page-level pending status then becomes the persistent feedback.
  useEffect(() => {
    if (
      submitSuccess &&
      !submitting &&
      payments.some((payment) => payment.status === "pending")
    ) {
      setSubmitSuccess("");
    }
  }, [submitSuccess, submitting, payments]);

  // Preserve the selected method unless it is no longer enabled.
  useEffect(() => {
    if (!data) return;

    setPaymentMethod((current) =>
      paymentMethods.some((method) => method.name === current)
        ? current
        : (paymentMethods[0]?.name ?? ""),
    );
  }, [data, paymentMethods]);

  const loadMembership = useCallback(async () => {
    await refetch();
  }, [refetch]);

  // Subscribe to changes affecting this player's membership page.
  useEffect(() => {
    if (!serverId || !userId) return;

    let active = true;

    const invalidateMembership = () => {
      if (active) {
        void queryClient.invalidateQueries({
          queryKey: ["membership", userId, serverId],
        });
      }
    };

    const channel = supabase
      .channel(`membership-${serverId}-${userId}-${player?.id ?? "pending"}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "players",
          filter: `user_id=eq.${userId}`,
        },
        invalidateMembership,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_payment_methods",
          filter: `server_id=eq.${serverId}`,
        },
        invalidateMembership,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        invalidateMembership,
      );

    if (player?.id) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_payments",
          filter: `player_id=eq.${player.id}`,
        },
        invalidateMembership,
      );
    }

    channel.subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.error("Membership realtime subscription failed:", status);
      }
    });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [serverId, userId, player?.id, queryClient]);

  // Refresh quietly when the user returns to this browser tab.
  useEffect(() => {
    if (!serverId || !userId) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({
          queryKey: ["membership", userId, serverId],
        });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [serverId, userId, queryClient]);

  const handleReceiptChange = (file: File | null) => {
    setReceiptError("");
    setSubmitError("");
    setSubmitSuccess("");

    if (!file) {
      setReceipt(null);
      return;
    }

    if (!RECEIPT_TYPES[file.type]) {
      setReceipt(null);
      setReceiptError("Choose a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > MAX_RECEIPT_SIZE) {
      setReceipt(null);
      setReceiptError("The receipt image must be 5 MB or smaller.");
      return;
    }

    setReceipt(file);
  };

  const handleSubmitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!player || !server || !serverId || !userId) return;

    setSubmitError("");
    setSubmitSuccess("");

    const selectedMonths = Number(months);

    if (
      !Number.isInteger(selectedMonths) ||
      selectedMonths < 1 ||
      selectedMonths > 120
    ) {
      setSubmitError("Choose a valid membership duration.");
      return;
    }

    const selectedMethod = paymentMethods.find(
      (method) => method.is_enabled && method.name === paymentMethod,
    );

    if (!selectedMethod) {
      setSubmitError("Choose an available payment method.");
      return;
    }

    if (!receipt) {
      setSubmitError("Please upload your payment receipt.");
      return;
    }

    if (payments.some((payment) => payment.status === "pending")) {
      setSubmitError("You already have a payment waiting for approval.");
      return;
    }

    if (player.status !== "active") {
      setSubmitError("Your player account is not active.");
      return;
    }

    if (!server.payment_enabled || Number(server.monthly_fee) <= 0) {
      setSubmitError("Payments are currently unavailable for this server.");
      return;
    }

    const amount = Number(server.monthly_fee) * selectedMonths;

    if (!Number.isFinite(amount) || amount <= 0) {
      setSubmitError("Unable to calculate the payment amount.");
      return;
    }

    setSubmitting(true);

    try {
      const extension = RECEIPT_TYPES[receipt.type];

      if (!extension) {
        throw new Error("Unsupported receipt image format.");
      }

      const receiptPath = `${serverId}/${player.id}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("payment-receipts")
        .upload(receiptPath, receipt, {
          contentType: receipt.type,
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: paymentError } = await supabase.rpc(
        "submit_server_payment",
        {
          p_player_id: player.id,
          p_amount: amount,
          p_payment_method: selectedMethod.name,
          p_receipt_path: receiptPath,
          p_description: description.trim() || null,
        },
      );

      if (paymentError) throw paymentError;

      setSubmitSuccess(
        "Your payment and receipt have been submitted. Waiting for owner approval.",
      );
      setMonths("1");
      setDescription("");
      setReceipt(null);

      const fileInput = document.getElementById(
        "payment-receipt",
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";

      await queryClient.invalidateQueries({ queryKey });
      await loadMembership();
    } catch (err) {
      console.error("Unable to submit payment:", err);
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to submit your payment. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenReceipt = async (payment: MembershipPayment) => {
    if (!payment.receipt_path) return;

    setOpeningReceipt(payment.id);

    try {
      const { data, error: signedUrlError } = await supabase.storage
        .from("payment-receipts")
        .createSignedUrl(payment.receipt_path, 60);

      if (signedUrlError) throw signedUrlError;

      setReceiptUrls((current) => ({
        ...current,
        [payment.id]: data.signedUrl,
      }));
    } catch (err) {
      console.error("Unable to open receipt:", err);
      setSubmitError(
        err instanceof Error ? err.message : "Unable to open this receipt.",
      );
    } finally {
      setOpeningReceipt(null);
    }
  };

  return {
    player,
    server,
    payments,
    paymentMethods,
    loading: Boolean(serverId && userId && isPending),
    error: queryError
      ? queryError instanceof Error
        ? queryError.message
        : "Unable to load membership information."
      : "",
    months,
    setMonths,
    paymentMethod,
    setPaymentMethod,
    description,
    setDescription,
    receipt,
    receiptError,
    submitting,
    submitError,
    submitSuccess,
    receiptUrls,
    openingReceipt,
    loadMembership,
    handleReceiptChange,
    handleSubmitPayment,
    handleOpenReceipt,
  };
}
