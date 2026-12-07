import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import {
  calculateOfferEstimate,
  countLetters,
  MAX_RECEIPT_SIZE,
  RECEIPT_TYPES,
  type MembershipPayment,
  type PlayerMembership,
  type ServerMembershipInfo,
  type ServerOffer,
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

export type SubscriptionPeriod = {
  id: string;
  server_id: string;
  player_id: string;
  offer_id: string;
  payment_id: string;
  starts_at: string;
  expires_at: string;
  created_at: string;
};

type MembershipData = {
  player: PlayerMembership | null;
  server: ServerMembershipInfo | null;
  payments: MembershipPayment[];
  paymentMethods: ServerPaymentMethod[];
  offers: ServerOffer[];
  subscriptionPeriods: SubscriptionPeriod[];
};

export function useMembership(serverId: string | undefined) {
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();

  const [months, setMonths] = useState("1");
  const [selectedOfferId, setSelectedOfferId] = useState("");
  const [buyerInput, setBuyerInput] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [description, setDescription] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptError, setReceiptError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [receiptUrls, setReceiptUrls] = useState<Record<string, string>>({});
  const [openingReceipt, setOpeningReceipt] = useState<string | null>(null);

  const queryKey = useMemo(
    () => ["membership", userId, serverId] as const,
    [userId, serverId],
  );

  const operationContext = userId && serverId ? `${userId}:${serverId}` : "";
  const operationContextRef = useRef(operationContext);
  const mutationRequestIdRef = useRef(0);
  const receiptRequestIdRef = useRef(0);
  const submittingRef = useRef(false);

  operationContextRef.current = operationContext;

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
          "id, minecraft_username, status, payment_status, game_access_status, membership_started_at, paid_through, membership_is_lifetime",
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
          offers: [],
          subscriptionPeriods: [],
        };
      }

      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select("name, monthly_fee, currency_code, timezone, payment_enabled")
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;

      if (!serverData) {
        throw new Error("Unable to load server information.");
      }

      const { data: paymentData, error: paymentError } = await supabase
        .from("server_payments")
        .select(
          "id, amount, payment_method, payment_reference, description, receipt_path, status, created_at, reviewed_at, offer_id, offer_name_snapshot, offer_type_snapshot, offer_price_snapshot, offer_description_snapshot, duration_type_snapshot, duration_value_snapshot, pricing_model_snapshot, pricing_input_type_snapshot, unit_price_snapshot, quantity_snapshot, unit_label_snapshot, buyer_input_snapshot, total_price_snapshot, monthly_fee_snapshot, months_purchased",
        )
        .eq("server_id", serverId)
        .eq("player_id", playerData.id)
        .order("created_at", { ascending: false });

      if (paymentError) throw paymentError;

      const { data: subscriptionPeriodData, error: subscriptionPeriodError } =
        await supabase
          .from("server_subscription_periods")
          .select(
            "id, server_id, player_id, offer_id, payment_id, starts_at, expires_at, created_at",
          )
          .eq("server_id", serverId)
          .eq("player_id", playerData.id)
          .order("created_at", { ascending: false });

      if (subscriptionPeriodError) throw subscriptionPeriodError;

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

      const { data: offerData, error: offerError } = await supabase
        .from("server_offers")
        .select(
          "id, server_id, name, description, offer_type, price, pricing_model, pricing_input_type, unit_label, duration_type, duration_value, is_active, sort_order",
        )
        .eq("server_id", serverId)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (offerError) throw offerError;

      return {
        player: playerData as PlayerMembership,
        server: serverData as ServerMembershipInfo,
        payments: (paymentData ?? []) as MembershipPayment[],
        paymentMethods: (methodData ?? []) as ServerPaymentMethod[],
        offers: (offerData ?? []) as ServerOffer[],
        subscriptionPeriods: (subscriptionPeriodData ??
          []) as SubscriptionPeriod[],
      };
    },
  });

  const player = data?.player ?? null;
  const server = data?.server ?? null;
  const payments = data?.payments ?? [];
  const paymentMethods = data?.paymentMethods ?? [];
  const offers = data?.offers ?? [];
  const subscriptionPeriods = data?.subscriptionPeriods ?? [];

  useEffect(() => {
    mutationRequestIdRef.current += 1;
    receiptRequestIdRef.current += 1;
    submittingRef.current = false;

    setMonths("1");
    setSelectedOfferId("");
    setBuyerInput("");
    setQuantity("1");
    setPaymentMethod("");
    setDescription("");
    setReceipt(null);
    setReceiptError("");
    setSubmitting(false);
    setSubmitSuccess(false);
    setReceiptUrls({});
    setOpeningReceipt(null);
  }, [operationContext]);

  useEffect(() => {
    if (!data) return;

    setPaymentMethod((current) =>
      paymentMethods.some((method) => method.name === current)
        ? current
        : (paymentMethods[0]?.name ?? ""),
    );

    setSelectedOfferId((current) =>
      offers.some((offer) => offer.id === current) ? current : "",
    );
  }, [data, paymentMethods, offers]);

  const loadMembership = useCallback(async () => {
    await refetch();
  }, [refetch]);

  useEffect(() => {
    if (!serverId || !userId) return;

    let active = true;

    const invalidateMembership = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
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
          event: "*",
          schema: "public",
          table: "server_offers",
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
      channel
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "server_payments",
            filter: `player_id=eq.${player.id}`,
          },
          invalidateMembership,
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "server_subscription_periods",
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
  }, [serverId, userId, player?.id, queryClient, queryKey]);

  useEffect(() => {
    if (!serverId || !userId) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [serverId, userId, queryClient, queryKey]);

  const handleReceiptChange = useCallback((file: File | null) => {
    setReceiptError("");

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
  }, []);

  const handleSubmitPayment = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      if (submittingRef.current) return;

      if (!player || !server || !serverId || !userId) return;

      const contextAtStart = operationContext;
      const requestId = ++mutationRequestIdRef.current;
      const operationQueryKey = queryKey;

      const isCurrentOperation = () =>
        operationContextRef.current === contextAtStart &&
        mutationRequestIdRef.current === requestId;

      setSubmitSuccess(false);

      const selectedOffer = selectedOfferId
        ? offers.find((offer) => offer.id === selectedOfferId)
        : null;

      if (selectedOfferId && !selectedOffer) {
        toast.error("Choose an available offer.");
        return;
      }

      const selectedMonths = Number(months);

      if (
        !selectedOffer &&
        (!Number.isInteger(selectedMonths) ||
          selectedMonths < 1 ||
          selectedMonths > 120)
      ) {
        toast.error("Choose a valid membership duration.");
        return;
      }

      const selectedMethod = paymentMethods.find(
        (method) => method.is_enabled && method.name === paymentMethod,
      );

      if (!selectedMethod) {
        toast.error("Choose an available payment method.");
        return;
      }

      if (!receipt) {
        toast.error("Please upload your payment receipt.");
        return;
      }

      if (payments.some((payment) => payment.status === "pending")) {
        toast.error("You already have a payment waiting for approval.");
        return;
      }

      if (player.status === "banned") {
        toast.error("Banned players cannot submit payments.");
        return;
      }

      if (!server.payment_enabled) {
        toast.error("Payments are currently unavailable for this server.");
        return;
      }

      if (selectedOffer) {
        if (!selectedOffer.is_active || Number(selectedOffer.price) <= 0) {
          toast.error("This offer is no longer available.");
          return;
        }

        if (
          selectedOffer.offer_type === "membership" &&
          player.membership_is_lifetime
        ) {
          toast.error("You already have lifetime membership.");
          return;
        }

        if (selectedOffer.pricing_model === "per_unit") {
          if (selectedOffer.pricing_input_type === "text") {
            const trimmedInput = buyerInput.trim();
            const letterCount = countLetters(trimmedInput);

            if (!trimmedInput || letterCount < 1 || letterCount > 10000) {
              toast.error(
                "Enter text containing at least one letter. The maximum is 10,000 letters.",
              );
              return;
            }
          } else if (selectedOffer.pricing_input_type === "quantity") {
            const parsedQuantity = Number(quantity);

            if (
              !Number.isInteger(parsedQuantity) ||
              parsedQuantity < 1 ||
              parsedQuantity > 10000
            ) {
              toast.error("Enter a quantity between 1 and 10,000.");
              return;
            }
          } else {
            toast.error("This offer has an invalid pricing configuration.");
            return;
          }
        }
      } else if (
        player.membership_is_lifetime ||
        Number(server.monthly_fee) <= 0
      ) {
        toast.error(
          player.membership_is_lifetime
            ? "You already have lifetime membership."
            : "Payments are currently unavailable for this server.",
        );
        return;
      }

      const amount = selectedOffer
        ? calculateOfferEstimate(selectedOffer, buyerInput, quantity)
        : Number(server.monthly_fee) * selectedMonths;

      if (amount === null || !Number.isFinite(amount) || amount <= 0) {
        toast.error("Unable to calculate the payment amount.");
        return;
      }

      submittingRef.current = true;
      setSubmitting(true);

      let uploadedReceiptPath: string | null = null;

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

        uploadedReceiptPath = receiptPath;

        if (!isCurrentOperation()) {
          const { error: cleanupError } = await supabase.storage
            .from("payment-receipts")
            .remove([receiptPath]);

          if (cleanupError) {
            console.error(
              "Unable to clean up an unused payment receipt:",
              cleanupError,
            );
          }

          uploadedReceiptPath = null;
          return;
        }

        const rpcName = selectedOffer
          ? "submit_server_offer_payment_v2"
          : "submit_server_payment";

        const rpcArgs = selectedOffer
          ? {
              p_player_id: player.id,
              p_offer_id: selectedOffer.id,
              p_payment_method: selectedMethod.name,
              p_receipt_path: receiptPath,
              p_description: description.trim() || null,
              p_quantity:
                selectedOffer.pricing_model === "per_unit" &&
                selectedOffer.pricing_input_type === "quantity"
                  ? Number(quantity)
                  : null,
              p_buyer_input:
                selectedOffer.pricing_model === "per_unit" &&
                selectedOffer.pricing_input_type === "text"
                  ? buyerInput.trim()
                  : null,
              p_expected_amount: null,
            }
          : {
              p_player_id: player.id,
              p_amount: amount,
              p_payment_method: selectedMethod.name,
              p_receipt_path: receiptPath,
              p_description: description.trim() || null,
            };

        const { error: paymentError } = await supabase.rpc(
          rpcName,
          rpcArgs as never,
        );

        if (paymentError) throw paymentError;

        uploadedReceiptPath = null;

        if (!isCurrentOperation()) return;

        setSubmitSuccess(true);

        toast.success(
          "Your payment and receipt have been submitted. Waiting for owner approval.",
        );

        setMonths("1");
        setSelectedOfferId("");
        setBuyerInput("");
        setQuantity("1");
        setDescription("");
        setReceipt(null);

        const fileInput = document.getElementById(
          "payment-receipt",
        ) as HTMLInputElement | null;

        if (fileInput) fileInput.value = "";

        void queryClient.invalidateQueries({
          queryKey: operationQueryKey,
        });
      } catch (err) {
        console.error("Unable to submit payment:", err);

        if (uploadedReceiptPath) {
          const { error: cleanupError } = await supabase.storage
            .from("payment-receipts")
            .remove([uploadedReceiptPath]);

          if (cleanupError) {
            console.error(
              "Unable to clean up the failed payment receipt:",
              cleanupError,
            );
          }
        }

        if (isCurrentOperation()) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Unable to submit your payment. Please try again.",
          );
        }
      } finally {
        if (isCurrentOperation()) {
          submittingRef.current = false;
          setSubmitting(false);
        }
      }
    },
    [
      player,
      server,
      serverId,
      userId,
      operationContext,
      queryKey,
      selectedOfferId,
      offers,
      months,
      buyerInput,
      quantity,
      paymentMethods,
      paymentMethod,
      receipt,
      payments,
      description,
      queryClient,
    ],
  );

  const handleOpenReceipt = useCallback(
    async (payment: MembershipPayment) => {
      if (!payment.receipt_path || !serverId || !userId) return;

      const contextAtStart = operationContext;
      const requestId = ++receiptRequestIdRef.current;

      const isCurrentRequest = () =>
        operationContextRef.current === contextAtStart &&
        receiptRequestIdRef.current === requestId;

      setOpeningReceipt(payment.id);

      try {
        const { data, error: signedUrlError } = await supabase.storage
          .from("payment-receipts")
          .createSignedUrl(payment.receipt_path, 60);

        if (signedUrlError) throw signedUrlError;

        if (!isCurrentRequest()) return;

        setReceiptUrls((current) => ({
          ...current,
          [payment.id]: data.signedUrl,
        }));
      } catch (err) {
        console.error("Unable to open receipt:", err);

        if (isCurrentRequest()) {
          toast.error(
            err instanceof Error ? err.message : "Unable to open this receipt.",
          );
        }
      } finally {
        if (isCurrentRequest()) {
          setOpeningReceipt(null);
        }
      }
    },
    [operationContext, serverId, userId],
  );

  return {
    player,
    server,
    payments,
    paymentMethods,
    offers,
    subscriptionPeriods,
    loading: Boolean(serverId && userId && isPending),
    error: queryError
      ? queryError instanceof Error
        ? queryError.message
        : "Unable to load membership information."
      : "",
    months,
    setMonths,
    selectedOfferId,
    setSelectedOfferId,
    buyerInput,
    setBuyerInput,
    quantity,
    setQuantity,
    paymentMethod,
    setPaymentMethod,
    description,
    setDescription,
    receipt,
    receiptError,
    submitting,
    submitSuccess,
    receiptUrls,
    openingReceipt,
    loadMembership,
    handleReceiptChange,
    handleSubmitPayment,
    handleOpenReceipt,
  };
}
