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
  type MembershipPaymentItem,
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

export type CheckoutBeneficiary = {
  player_id: string;
  minecraft_username: string;
};

export type OfferCartItem = {
  offerId: string;
  buyerInput: string;
  quantity: string;
  beneficiaryPlayerId: string;
};

type MembershipPaymentWithItems = MembershipPayment & {
  player_minecraft_username_snapshot: string | null;
  items: MembershipPaymentItem[];
};

type MembershipData = {
  player: PlayerMembership | null;
  server: ServerMembershipInfo | null;
  payments: MembershipPaymentWithItems[];
  paymentMethods: ServerPaymentMethod[];
  offers: ServerOffer[];
  subscriptionPeriods: SubscriptionPeriod[];
  beneficiaries: CheckoutBeneficiary[];
};

type OfferCartItemUpdate = {
  buyerInput?: string;
  quantity?: string;
  beneficiaryPlayerId?: string;
};

const MAX_CART_ITEMS = 20;

export function useMembership(serverId: string | undefined) {
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();

  const [months, setMonths] = useState("1");
  const [cartItems, setCartItems] = useState<OfferCartItem[]>([]);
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
          beneficiaries: [],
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
          "id, amount, payment_method, payment_reference, description, receipt_path, status, created_at, reviewed_at, offer_id, offer_name_snapshot, offer_type_snapshot, offer_price_snapshot, offer_description_snapshot, duration_type_snapshot, duration_value_snapshot, pricing_model_snapshot, pricing_input_type_snapshot, unit_price_snapshot, quantity_snapshot, unit_label_snapshot, buyer_input_snapshot, total_price_snapshot, monthly_fee_snapshot, months_purchased, player_minecraft_username_snapshot",
        )
        .eq("server_id", serverId)
        .eq("player_id", playerData.id)
        .order("created_at", { ascending: false });

      if (paymentError) throw paymentError;

      const paymentIds = (paymentData ?? []).map((payment) => payment.id);

      let paymentItems: MembershipPaymentItem[] = [];

      if (paymentIds.length > 0) {
        const { data: paymentItemData, error: paymentItemError } =
          await supabase
            .from("server_payment_items")
            .select(
              "id, payment_id, offer_id, beneficiary_player_id, offer_name_snapshot, offer_type_snapshot, offer_price_snapshot, offer_description_snapshot, duration_type_snapshot, duration_value_snapshot, pricing_model_snapshot, pricing_input_type_snapshot, unit_price_snapshot, quantity_snapshot, unit_label_snapshot, buyer_input_snapshot, total_price_snapshot, player_minecraft_username_snapshot, player_discord_username_snapshot, created_at",
            )
            .eq("server_id", serverId)
            .in("payment_id", paymentIds)
            .order("created_at", { ascending: true });

        if (paymentItemError) throw paymentItemError;

        paymentItems = (paymentItemData ?? []) as MembershipPaymentItem[];
      }

      const paymentItemsByPaymentId = new Map<
        string,
        MembershipPaymentItem[]
      >();

      for (const item of paymentItems) {
        const existingItems =
          paymentItemsByPaymentId.get(item.payment_id) ?? [];

        existingItems.push(item);
        paymentItemsByPaymentId.set(item.payment_id, existingItems);
      }

      const payments: MembershipPaymentWithItems[] = (paymentData ?? []).map(
        (payment) => ({
          ...(payment as MembershipPayment),
          player_minecraft_username_snapshot:
            payment.player_minecraft_username_snapshot,
          items: paymentItemsByPaymentId.get(payment.id) ?? [],
        }),
      );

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

      const { data: beneficiaryData, error: beneficiaryError } =
        await supabase.rpc("get_checkout_beneficiaries", {
          p_server_id: serverId,
        } as never);

      if (beneficiaryError) throw beneficiaryError;

      return {
        player: playerData as PlayerMembership,
        server: serverData as ServerMembershipInfo,
        payments,
        paymentMethods: (methodData ?? []) as ServerPaymentMethod[],
        offers: (offerData ?? []) as ServerOffer[],
        subscriptionPeriods: (subscriptionPeriodData ??
          []) as SubscriptionPeriod[],
        beneficiaries: (beneficiaryData ?? []) as CheckoutBeneficiary[],
      };
    },
  });

  const player = data?.player ?? null;
  const server = data?.server ?? null;
  const payments = data?.payments ?? [];
  const paymentMethods = data?.paymentMethods ?? [];
  const offers = data?.offers ?? [];
  const subscriptionPeriods = data?.subscriptionPeriods ?? [];
  const beneficiaries = data?.beneficiaries ?? [];

  useEffect(() => {
    mutationRequestIdRef.current += 1;
    receiptRequestIdRef.current += 1;
    submittingRef.current = false;

    setMonths("1");
    setCartItems([]);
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

    setCartItems((current) =>
      current
        .filter((item) =>
          offers.some((offer) => offer.id === item.offerId && offer.is_active),
        )
        .map((item) => ({
          ...item,
          beneficiaryPlayerId: beneficiaries.some(
            (beneficiary) => beneficiary.player_id === item.beneficiaryPlayerId,
          )
            ? item.beneficiaryPlayerId
            : (player?.id ?? ""),
        })),
    );
  }, [data, paymentMethods, offers, beneficiaries, player?.id]);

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
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_payment_items",
          filter: `server_id=eq.${serverId}`,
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

  const addOfferToCart = useCallback(
    (offerId: string) => {
      const offer = offers.find(
        (item) => item.id === offerId && item.is_active,
      );

      if (!offer) {
        toast.error("This offer is no longer available.");
        return;
      }

      if (!player) return;

      setCartItems((current) => {
        if (current.some((item) => item.offerId === offerId)) {
          return current;
        }

        if (current.length >= MAX_CART_ITEMS) {
          toast.error(`You can select up to ${MAX_CART_ITEMS} offers.`);
          return current;
        }

        if (
          offer.offer_type === "membership" &&
          current.some((item) => {
            const existingOffer = offers.find(
              (candidate) => candidate.id === item.offerId,
            );
            return existingOffer?.offer_type === "membership";
          })
        ) {
          toast.error(
            "You can only include one membership offer per checkout.",
          );
          return current;
        }

        return [
          ...current,
          {
            offerId,
            buyerInput: "",
            quantity: "1",
            beneficiaryPlayerId: player.id,
          },
        ];
      });
    },
    [offers, player],
  );

  const removeOfferFromCart = useCallback((offerId: string) => {
    setCartItems((current) =>
      current.filter((item) => item.offerId !== offerId),
    );
  }, []);

  const updateCartItem = useCallback(
    (offerId: string, updates: OfferCartItemUpdate) => {
      setCartItems((current) =>
        current.map((item) =>
          item.offerId === offerId ? { ...item, ...updates } : item,
        ),
      );
    },
    [],
  );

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

      const hasOffers = offers.length > 0;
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

      const selectedMonths = Number(months);

      if (hasOffers && cartItems.length === 0) {
        toast.error("Add at least one offer to your checkout.");
        return;
      }

      if (hasOffers && cartItems.length > MAX_CART_ITEMS) {
        toast.error(`You can select up to ${MAX_CART_ITEMS} offers.`);
        return;
      }

      if (
        !hasOffers &&
        (!Number.isInteger(selectedMonths) ||
          selectedMonths < 1 ||
          selectedMonths > 120)
      ) {
        toast.error("Choose a membership duration between 1 and 120 months.");
        return;
      }

      if (
        !hasOffers &&
        (player.membership_is_lifetime || Number(server.monthly_fee) <= 0)
      ) {
        toast.error(
          player.membership_is_lifetime
            ? "You already have lifetime membership."
            : "Payments are currently unavailable for this server.",
        );
        return;
      }

      const checkoutItems: Array<{
        offer_id: string;
        beneficiary_player_id: string;
        quantity?: number;
        buyer_input?: string;
      }> = [];

      let checkoutAmount = 0;
      let membershipCount = 0;

      if (hasOffers) {
        const seenOfferIds = new Set<string>();
        const validBeneficiaryIds = new Set(
          beneficiaries.map((beneficiary) => beneficiary.player_id),
        );

        for (const cartItem of cartItems) {
          if (seenOfferIds.has(cartItem.offerId)) {
            toast.error("An offer can only appear once in your checkout.");
            return;
          }

          seenOfferIds.add(cartItem.offerId);

          const offer = offers.find(
            (item) => item.id === cartItem.offerId && item.is_active,
          );

          if (!offer || Number(offer.price) <= 0) {
            toast.error("One of your selected offers is no longer available.");
            return;
          }

          if (
            !cartItem.beneficiaryPlayerId ||
            !validBeneficiaryIds.has(cartItem.beneficiaryPlayerId)
          ) {
            toast.error(`Choose a valid recipient for "${offer.name}".`);
            return;
          }

          if (offer.offer_type === "membership") {
            membershipCount += 1;
          }

          if (membershipCount > 1) {
            toast.error("Only one membership offer is allowed per checkout.");
            return;
          }

          let itemQuantity: number | undefined;
          let itemBuyerInput: string | undefined;

          if (offer.pricing_model === "per_unit") {
            if (offer.pricing_input_type === "text") {
              const trimmedInput = cartItem.buyerInput.trim();
              const letterCount = countLetters(trimmedInput);

              if (!trimmedInput || letterCount < 1 || letterCount > 10000) {
                toast.error(
                  `Enter valid text for "${offer.name}". The maximum is 10,000 letters.`,
                );
                return;
              }

              itemBuyerInput = trimmedInput;
            } else if (offer.pricing_input_type === "quantity") {
              const parsedQuantity = Number(cartItem.quantity);

              if (
                !Number.isInteger(parsedQuantity) ||
                parsedQuantity < 1 ||
                parsedQuantity > 10000
              ) {
                toast.error(
                  `Enter a quantity between 1 and 10,000 for "${offer.name}".`,
                );
                return;
              }

              itemQuantity = parsedQuantity;
            } else {
              toast.error(
                `"${offer.name}" has an invalid pricing configuration.`,
              );
              return;
            }
          }

          const lineTotal = calculateOfferEstimate(
            offer,
            cartItem.buyerInput,
            cartItem.quantity,
          );

          if (
            lineTotal === null ||
            !Number.isFinite(lineTotal) ||
            lineTotal <= 0
          ) {
            toast.error(`Unable to calculate the price for "${offer.name}".`);
            return;
          }

          checkoutAmount += lineTotal;

          checkoutItems.push({
            offer_id: offer.id,
            beneficiary_player_id: cartItem.beneficiaryPlayerId,
            ...(itemQuantity !== undefined ? { quantity: itemQuantity } : {}),
            ...(itemBuyerInput !== undefined
              ? { buyer_input: itemBuyerInput }
              : {}),
          });
        }
      }

      const legacyAmount = Number(server.monthly_fee) * selectedMonths;
      const amount = hasOffers ? checkoutAmount : legacyAmount;

      if (!Number.isFinite(amount) || amount <= 0) {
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

        const rpcName = hasOffers
          ? "submit_server_offer_checkout"
          : "submit_server_payment";

        const rpcArgs = hasOffers
          ? {
              p_player_id: player.id,
              p_items: checkoutItems,
              p_payment_method: selectedMethod.name,
              p_receipt_path: receiptPath,
              p_description: description.trim() || null,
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
        setCartItems([]);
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
      offers,
      cartItems,
      beneficiaries,
      months,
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
    beneficiaries,
    loading: Boolean(serverId && userId && isPending),
    error: queryError
      ? queryError instanceof Error
        ? queryError.message
        : "Unable to load membership information."
      : "",
    months,
    setMonths,
    cartItems,
    addOfferToCart,
    removeOfferFromCart,
    updateCartItem,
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
