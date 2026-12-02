import { useCallback, useEffect, useState, type FormEvent } from "react";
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

export function useMembership(serverId: string | undefined) {
  const { user } = useAuth();

  const [player, setPlayer] = useState<PlayerMembership | null>(null);
  const [server, setServer] = useState<ServerMembershipInfo | null>(null);
  const [payments, setPayments] = useState<MembershipPayment[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<ServerPaymentMethod[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const loadMembership = useCallback(async () => {
    if (!serverId || !user?.id) {
      setError("Unable to identify your account or server.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data: playerData, error: playerError } = await supabase
        .from("players")
        .select(
          "id, minecraft_username, status, payment_status, game_access_status, membership_started_at, paid_through",
        )
        .eq("server_id", serverId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (playerError) throw playerError;

      if (!playerData) {
        setPlayer(null);
        setServer(null);
        setPayments([]);
        setPaymentMethods([]);
        setPaymentMethod("");
        return;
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

      const enabledMethods = (methodData ?? []) as ServerPaymentMethod[];

      setPlayer(playerData as PlayerMembership);
      setServer(serverData as ServerMembershipInfo);
      setPayments((paymentData || []) as MembershipPayment[]);
      setPaymentMethods(enabledMethods);

      // Keep the current selection if it is still enabled.
      setPaymentMethod((current) =>
        enabledMethods.some((method) => method.name === current)
          ? current
          : (enabledMethods[0]?.name ?? ""),
      );
    } catch (err) {
      console.error("Unable to load membership:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load membership information.",
      );
    } finally {
      setLoading(false);
    }
  }, [serverId, user?.id]);

  useEffect(() => {
    void loadMembership();
  }, [loadMembership]);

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

    if (!player || !server || !serverId || !user?.id) return;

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
    loading,
    error,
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
