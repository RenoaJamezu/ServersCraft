
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  BellRing,
  CreditCard,
  ExternalLink,
  FileImage,
  LoaderCircle,
  Package,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import type {
  PlayerMembership,
  ServerMembershipInfo,
  ServerOffer,
} from "../utils/membershipHelpers";
import type {
  CheckoutBeneficiary,
  OfferCartItem,
  ServerPaymentMethod,
} from "../hooks/useMembership";
import {
  calculateOfferEstimate,
  countCustomTextUnits,
  isValidCustomText,
  formatMoney,
} from "../utils/membershipHelpers";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";

type PaymentFormProps = {
  player: PlayerMembership;
  server: ServerMembershipInfo;
  paymentMethods: ServerPaymentMethod[];
  offers: ServerOffer[];
  beneficiaries: CheckoutBeneficiary[];
  cartItems: OfferCartItem[];
  onRemoveOfferFromCart: (cartItemId: string) => void;
  onUpdateCartItem: (
    cartItemId: string,
    updates: {
      buyerInput?: string;
      quantity?: string;
      beneficiaryPlayerId?: string;
    },
  ) => void;
  hasPendingPayment: boolean;
  months: string;
  onMonthsChange: (value: string) => void;
  paymentMethod: string;
  onPaymentMethodChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  receipt: File | null;
  receiptError: string;
  onReceiptChange: (file: File | null) => void;
  submitting: boolean;
  submitSuccess: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
};

function getSafePaymentLink(value: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function getOfferDuration(offer: ServerOffer) {
  if (
    offer.offer_type !== "membership" &&
    offer.offer_type !== "subscription"
  ) {
    return null;
  }

  if (offer.offer_type === "membership" && offer.duration_type === "lifetime") {
    return "Lifetime access";
  }

  if (!offer.duration_value || !offer.duration_type) {
    return offer.offer_type === "subscription"
      ? "Fixed duration"
      : "Membership";
  }

  const unit = offer.duration_type === "days" ? "day" : "month";

  return `${offer.duration_value} ${unit}${offer.duration_value === 1 ? "" : "s"}`;
}

function getOfferTypeLabel(offer: ServerOffer) {
  switch (offer.offer_type) {
    case "membership":
      return "Membership";
    case "subscription":
      return "Subscription";
    case "perk":
      return "Perk";
    case "product":
      return "Product";
  }
}

function getOfferPurchaseNote(offer: ServerOffer) {
  switch (offer.offer_type) {
    case "membership":
      return "One-time payment. The recipient's membership becomes active after the server owner approves it.";
    case "subscription":
      return "One-time payment. The recipient's subscription benefit becomes active after owner approval and expires after this fixed duration. It does not grant Minecraft access.";
    case "perk":
    case "product":
      return "One-time payment. Owner approval confirms that this purchase is fulfilled.";
  }
}

function getOfferIcon(offer: ServerOffer) {
  switch (offer.offer_type) {
    case "membership":
      return ShieldCheck;
    case "subscription":
      return BellRing;
    case "perk":
    case "product":
      return Package;
  }
}

function getOfferPriceLabel(offer: ServerOffer) {
  if (offer.pricing_model !== "per_unit") return null;
  return `per ${offer.unit_label?.trim() || "unit"}`;
}

function getBeneficiaryName(
  beneficiaryId: string,
  beneficiaries: CheckoutBeneficiary[],
  payer: PlayerMembership,
) {
  if (beneficiaryId === payer.id) {
    return `${payer.minecraft_username} (You)`;
  }

  return (
    beneficiaries.find((item) => item.player_id === beneficiaryId)
      ?.minecraft_username ?? "Unknown player"
  );
}

export default function PaymentForm({
  player,
  server,
  paymentMethods,
  offers,
  beneficiaries,
  cartItems,
  onRemoveOfferFromCart,
  onUpdateCartItem,
  hasPendingPayment,
  months,
  onMonthsChange,
  paymentMethod,
  onPaymentMethodChange,
  description,
  onDescriptionChange,
  receipt,
  receiptError,
  onReceiptChange,
  submitting,
  submitSuccess,
  onSubmit,
}: PaymentFormProps) {
  const [isOpen, setIsOpen] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const submittingRef = useRef(submitting);
  const previousSubmitSuccessRef = useRef(submitSuccess);

  submittingRef.current = submitting;

  useBodyScrollLock(isOpen);

  useEffect(() => {
    const wasSuccessful = previousSubmitSuccessRef.current;

    if (isOpen && !wasSuccessful && submitSuccess) {
      setIsOpen(false);
    }

    previousSubmitSuccessRef.current = submitSuccess;
  }, [submitSuccess, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    previousActiveElementRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (!submittingRef.current) setIsOpen(false);
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getAttribute("aria-hidden") !== "true");

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      } else if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousActiveElementRef.current?.focus();
      previousActiveElementRef.current = null;
    };
  }, [isOpen]);

  const hasOffers = offers.length > 0;
  const availableOffers = offers.filter((offer) => offer.is_active);

  const cartOffers = useMemo(
    () =>
      cartItems.flatMap((item) => {
        const offer = availableOffers.find(
          (candidate) => candidate.id === item.offerId,
        );

        return offer ? [{ item, offer }] : [];
      }),
    [cartItems, availableOffers],
  );

  const selectedMethod = paymentMethods.find(
    (method) => method.name === paymentMethod && method.is_enabled,
  );

  const safePaymentLink = getSafePaymentLink(
    selectedMethod?.payment_link ?? null,
  );

  const selectedMonths = Number(months);

  const legacyPaymentAmount =
    Number.isInteger(selectedMonths) && selectedMonths >= 1
      ? Number(server.monthly_fee) * selectedMonths
      : 0;

  const cartEstimate = cartOffers.reduce((total, { item, offer }) => {
    const lineTotal = calculateOfferEstimate(
      offer,
      item.buyerInput,
      item.quantity,
    );

    return lineTotal === null ? total : total + lineTotal;
  }, 0);

  const validBeneficiaryIds = useMemo(
    () => new Set(beneficiaries.map((item) => item.player_id)),
    [beneficiaries],
  );

  const membershipBeneficiaries = new Set<string>();

  const cartValidation = cartOffers.map(({ item, offer }) => {
    if (
      !item.beneficiaryPlayerId ||
      !validBeneficiaryIds.has(item.beneficiaryPlayerId)
    ) {
      return {
        offer,
        valid: false,
        message: "Choose a valid recipient for this offer.",
      };
    }

    if (Number(offer.price) <= 0) {
      return {
        offer,
        valid: false,
        message: "This offer has an invalid price.",
      };
    }

    if (offer.offer_type === "membership") {
      if (membershipBeneficiaries.has(item.beneficiaryPlayerId)) {
        return {
          offer,
          valid: false,
          message: "Each player can receive only one membership per checkout.",
        };
      }

      membershipBeneficiaries.add(item.beneficiaryPlayerId);
    }

    if (offer.pricing_model !== "per_unit") {
      return { offer, valid: true, message: "" };
    }

    if (offer.pricing_input_type === "text") {
      const valid = isValidCustomText(item.buyerInput);

      return {
        offer,
        valid,
        message: !item.buyerInput
          ? "Enter the text you want to purchase."
          : "Use letters and numbers only, with no spaces or special characters.",
      };
    }

    if (offer.pricing_input_type === "quantity") {
      const quantity = Number(item.quantity);
      const valid =
        Number.isInteger(quantity) && quantity >= 1 && quantity <= 10000;

      return {
        offer,
        valid,
        message: "Enter a quantity between 1 and 10,000.",
      };
    }

    return {
      offer,
      valid: false,
      message: "This offer has an invalid pricing configuration.",
    };
  });

  const hasValidCart =
    cartOffers.length > 0 &&
    cartOffers.length === cartItems.length &&
    cartValidation.every((item) => item.valid) &&
    Number.isFinite(cartEstimate) &&
    cartEstimate > 0;

  const hasValidLegacySelection =
    !player.membership_is_lifetime &&
    Number(server.monthly_fee) > 0 &&
    Number.isInteger(selectedMonths) &&
    selectedMonths >= 1 &&
    selectedMonths <= 120;

  const hasValidSelection = hasOffers ? hasValidCart : hasValidLegacySelection;
  const paymentAmount = hasOffers ? cartEstimate : legacyPaymentAmount;

  const canOpenPayment =
    server.payment_enabled &&
    player.status !== "banned" &&
    !hasPendingPayment &&
    paymentMethods.length > 0 &&
    Boolean(selectedMethod) &&
    (hasOffers
      ? cartItems.length > 0 && cartOffers.length === cartItems.length
      : hasValidLegacySelection);

  const canSubmitPayment = canOpenPayment && hasValidSelection;

  const unavailableMessage = !server.payment_enabled
    ? "Payments are currently unavailable for this server."
    : player.status === "banned"
      ? "Banned players cannot submit payments."
      : paymentMethods.length === 0
        ? "The server owner hasn't configured any payment methods yet. Please contact the owner for payment instructions."
        : hasOffers && availableOffers.length === 0
          ? "There are no offers available for your account right now."
          : !hasOffers && !hasValidLegacySelection
            ? player.membership_is_lifetime
              ? "You already have lifetime membership."
              : "Membership payments are currently unavailable."
            : null;

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!paymentMethod || !selectedMethod) {
      toast.error("Please select an available payment method.");
      return;
    }

    if (hasOffers && cartItems.length === 0) {
      toast.error("Add at least one offer to your checkout.");
      return;
    }

    if (hasOffers && !hasValidCart) {
      const invalidItem = cartValidation.find((item) => !item.valid);

      toast.error(
        invalidItem
          ? `${invalidItem.offer.name}: ${invalidItem.message}`
          : "Check your selected offers and try again.",
      );
      return;
    }

    if (!hasOffers && !hasValidLegacySelection) {
      toast.error("Enter a membership duration between 1 and 120 months.");
      return;
    }

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      toast.error(
        "The payment amount is invalid. Please check your selection.",
      );
      return;
    }

    if (!receipt) {
      toast.error("Please upload your payment receipt before submitting.");
      receiptInputRef.current?.focus();
      return;
    }

    if (receiptError) {
      toast.error(receiptError);
      receiptInputRef.current?.focus();
      return;
    }

    if (!canSubmitPayment) {
      toast.error("Please check your payment details and try again.");
      return;
    }

    await onSubmit(event);
  }

  return (
    <>
      <section
        className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
        aria-labelledby="payment-section-title"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10"
              aria-hidden="true"
            >
              <CreditCard size={19} className="text-emerald-400" />
            </div>

            <div>
              <h3
                id="payment-section-title"
                className="text-sm font-semibold text-zinc-100"
              >
                Submit a payment
              </h3>
              <p className="mt-1 text-sm leading-6 text-zinc-400">
                {hasOffers
                  ? "Review your selected offers and submit one payment with a single receipt. Each offer can have a different recipient."
                  : "Pay your membership fee and upload your receipt for owner approval."}
              </p>

              {!hasOffers && Number(server.monthly_fee) > 0 && (
                <p className="mt-2 text-xs text-zinc-500">
                  {formatMoney(
                    Number(server.monthly_fee),
                    server.currency_code,
                  )}{" "}
                  per month
                </p>
              )}
            </div>
          </div>

          {canOpenPayment && (
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:w-auto"
            >
              <CreditCard size={16} aria-hidden="true" />
              Submit payment
            </button>
          )}
        </div>

        {hasOffers && cartItems.length > 0 && (
          <div className="mt-5 space-y-3 border-t border-zinc-800 pt-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-zinc-200">
                Checkout summary
              </h4>
              <span className="text-xs text-zinc-500">
                {cartItems.length} {cartItems.length === 1 ? "offer" : "offers"}
              </span>
            </div>

            {cartOffers.map(({ item, offer }) => {
              const recipientName = getBeneficiaryName(
                item.beneficiaryPlayerId,
                beneficiaries,
                player,
              );

              return (
                <div
                  key={item.cartItemId}
                  className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-200">
                      {offer.name}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {getOfferTypeLabel(offer)}
                      {offer.pricing_model === "per_unit" &&
                        ` · ${getOfferPriceLabel(offer)}`}
                    </p>
                    <div className="mt-2 flex items-center gap-2 rounded-lg border border-emerald-400/15 bg-emerald-400/5 px-2.5 py-2">
                      <UserRound
                        size={14}
                        className="shrink-0 text-emerald-400"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                          Added to account
                        </p>
                        <p className="truncate text-xs font-semibold text-emerald-300">
                          {recipientName}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:shrink-0">
                    <span className="text-sm font-semibold text-zinc-100">
                      {formatMoney(
                        calculateOfferEstimate(
                          offer,
                          item.buyerInput,
                          item.quantity,
                        ) ?? 0,
                        server.currency_code,
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveOfferFromCart(item.cartItemId)}
                      aria-label={`Remove ${offer.name} from checkout`}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-red-400/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="flex items-center justify-between border-t border-zinc-800 pt-3">
              <span className="text-sm font-medium text-zinc-400">
                Estimated total
              </span>
              <span className="text-lg font-semibold text-zinc-100">
                {formatMoney(cartEstimate, server.currency_code)}
              </span>
            </div>
          </div>
        )}

        {hasPendingPayment && (
          <div
            className="mt-5 flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm leading-6 text-amber-300"
            role="status"
          >
            <LoaderCircle
              size={17}
              className="mt-0.5 shrink-0 animate-spin text-amber-400"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Payment submitted</p>
              <p className="mt-1 text-amber-300/80">
                Your payment and receipt have been submitted successfully.
                Waiting for owner approval. You can submit another payment after
                this one has been reviewed.
              </p>
            </div>
          </div>
        )}

        {unavailableMessage && !hasPendingPayment && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4 text-sm leading-6 text-zinc-400">
            <span className="mt-0.5 shrink-0 text-zinc-500" aria-hidden="true">
              !
            </span>
            {unavailableMessage}
          </div>
        )}
      </section>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setIsOpen(false);
            }
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-modal-title"
            aria-describedby="payment-modal-description"
            tabIndex={-1}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl outline-none"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-800 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="payment-modal-title"
                  className="text-lg font-semibold text-zinc-100"
                >
                  Submit a payment
                </h2>
                <p
                  id="payment-modal-description"
                  className="mt-1 text-sm text-zinc-500"
                >
                  Complete the details below to submit your checkout.
                </p>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={submitting}
                aria-label="Close payment form"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              noValidate
              className="min-h-0 flex-1 overflow-y-auto"
            >
              <div className="space-y-5 p-5 sm:p-6">
                {hasOffers ? (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-200">
                        Your selected offers
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-zinc-500">
                        Choose who receives each offer, then provide any
                        required customization or quantity.
                      </p>
                    </div>

                    {cartOffers.length === 0 ? (
                      <p className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 text-sm text-zinc-400">
                        Your checkout is empty. Add an offer before submitting
                        payment.
                      </p>
                    ) : (
                      cartOffers.map(({ item, offer }) => {
                        const OfferIcon = getOfferIcon(offer);
                        const isTextOffer =
                          offer.pricing_model === "per_unit" &&
                          offer.pricing_input_type === "text";
                        const textUnits = isTextOffer
                          ? countCustomTextUnits(item.buyerInput)
                          : 0;
                        const validCustomText =
                          !isTextOffer || isValidCustomText(item.buyerInput);
                        const lineTotal = calculateOfferEstimate(
                          offer,
                          item.buyerInput,
                          item.quantity,
                        );
                        const recipientId = beneficiaries.some(
                          (beneficiary) =>
                            beneficiary.player_id === item.beneficiaryPlayerId,
                        )
                          ? item.beneficiaryPlayerId
                          : player.id;

                        return (
                          <article
                            key={item.cartItemId}
                            className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-start gap-3">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
                                  <OfferIcon size={19} aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-zinc-100">
                                    {offer.name}
                                  </p>
                                  <p className="mt-1 text-xs text-zinc-500">
                                    {getOfferTypeLabel(offer)}
                                    {getOfferDuration(offer) &&
                                      ` · ${getOfferDuration(offer)}`}
                                  </p>
                                </div>
                              </div>

                              <div className="shrink-0 text-right">
                                <p className="text-base font-semibold text-white">
                                  {formatMoney(
                                    Number(offer.price),
                                    server.currency_code,
                                  )}
                                </p>
                                {getOfferPriceLabel(offer) && (
                                  <p className="mt-0.5 text-xs text-zinc-500">
                                    {getOfferPriceLabel(offer)}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 border-t border-zinc-800 pt-4">
                              <label
                                htmlFor={`payment-beneficiary-${item.cartItemId}`}
                                className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-300"
                              >
                                <UserRound
                                  size={15}
                                  className="text-emerald-400"
                                  aria-hidden="true"
                                />
                                Recipient
                                <span className="text-red-400">*</span>
                              </label>
                              <select
                                id={`payment-beneficiary-${item.cartItemId}`}
                                value={recipientId}
                                onChange={(event) =>
                                  onUpdateCartItem(item.cartItemId, {
                                    beneficiaryPlayerId: event.target.value,
                                  })
                                }
                                disabled={submitting}
                                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {beneficiaries.map((beneficiary) => (
                                  <option
                                    key={beneficiary.player_id}
                                    value={beneficiary.player_id}
                                  >
                                    {beneficiary.player_id === player.id
                                      ? `${beneficiary.minecraft_username} (You)`
                                      : beneficiary.minecraft_username}
                                  </option>
                                ))}
                              </select>
                              <p className="mt-2 text-xs leading-5 text-zinc-500">
                                You are paying for this offer. The selected
                                player will receive it after approval.
                              </p>
                            </div>

                            {offer.description && (
                              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-400">
                                {offer.description}
                              </p>
                            )}

                            {isTextOffer && (
                              <div className="mt-4 border-t border-zinc-800 pt-4">
                                <label
                                  htmlFor={`payment-buyer-input-${item.cartItemId}`}
                                  className="mb-2 block text-sm font-medium text-zinc-300"
                                >
                                  Enter your text{" "}
                                  <span className="text-red-400">*</span>
                                </label>

                                <input
                                  id={`payment-buyer-input-${item.cartItemId}`}
                                  type="text"
                                  value={item.buyerInput}
                                  disabled={submitting}
                                  aria-invalid={
                                    Boolean(item.buyerInput) &&
                                    !validCustomText
                                  }
                                  onChange={(event) =>
                                    onUpdateCartItem(item.cartItemId, {
                                      buyerInput: event.target.value,
                                    })
                                  }
                                  placeholder="Enter letters and numbers..."
                                  className={`w-full rounded-lg border bg-zinc-950 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-60 ${Boolean(item.buyerInput) &&
                                      !validCustomText
                                      ? "border-red-400/50 focus:border-red-400"
                                      : "border-zinc-800 focus:border-emerald-400"
                                    }`}
                                />

                                <div className="mt-2 flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:justify-between">
                                  <p className="text-zinc-500">
                                    Letters and numbers only. Each character
                                    counts as one unit.
                                  </p>

                                  <p
                                    className={
                                      Boolean(item.buyerInput) &&
                                        !validCustomText
                                        ? "shrink-0 text-red-400"
                                        : "shrink-0 text-zinc-400"
                                    }
                                    aria-live="polite"
                                  >
                                    {validCustomText
                                      ? textUnits
                                      : item.buyerInput.length}{" "}
                                    characters
                                  </p>
                                </div>

                                {Boolean(item.buyerInput) &&
                                  !validCustomText && (
                                    <p
                                      className="mt-2 text-xs text-red-400"
                                      role="alert"
                                    >
                                      Remove spaces and special characters.
                                      Only A–Z and 0–9 are accepted.
                                    </p>
                                  )}
                              </div>
                            )}

                            {offer.pricing_model === "per_unit" &&
                              offer.pricing_input_type === "quantity" && (
                                <div className="mt-4 border-t border-zinc-800 pt-4">
                                  <label
                                    htmlFor={`payment-quantity-${item.cartItemId}`}
                                    className="mb-2 block text-sm font-medium text-zinc-300"
                                  >
                                    Quantity{" "}
                                    <span className="text-red-400">*</span>
                                  </label>
                                  <input
                                    id={`payment-quantity-${item.cartItemId}`}
                                    type="number"
                                    min={1}
                                    max={10000}
                                    step={1}
                                    value={item.quantity}
                                    disabled={submitting}
                                    onChange={(event) =>
                                      onUpdateCartItem(item.cartItemId, {
                                        quantity: event.target.value,
                                      })
                                    }
                                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-60"
                                  />
                                  <p className="mt-2 text-xs text-zinc-500">
                                    Enter a quantity between 1 and 10,000{" "}
                                    {offer.unit_label?.trim() || "units"}.
                                  </p>
                                </div>
                              )}

                            <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-800 pt-3">
                              <p className="text-xs leading-5 text-zinc-500">
                                {getOfferPurchaseNote(offer)}
                              </p>
                              <p className="shrink-0 text-sm font-semibold text-zinc-100">
                                {formatMoney(
                                  lineTotal ?? 0,
                                  server.currency_code,
                                )}
                              </p>
                            </div>
                          </article>
                        );
                      })
                    )}

                    {player.membership_is_lifetime && (
                      <p className="text-xs leading-5 text-zinc-500">
                        You already have lifetime membership. You can still
                        purchase a membership offer for another eligible player.
                      </p>
                    )}

                    <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
                      <span className="text-sm font-medium text-zinc-300">
                        Checkout total
                      </span>
                      <span className="text-lg font-semibold text-zinc-100">
                        {formatMoney(cartEstimate, server.currency_code)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="payment-months"
                        className="mb-2 block text-sm font-medium text-zinc-300"
                      >
                        Membership duration
                      </label>
                      <input
                        id="payment-months"
                        type="number"
                        min="1"
                        max="120"
                        step="1"
                        value={months}
                        onChange={(event) => onMonthsChange(event.target.value)}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                      />
                      <p className="mt-2 text-xs text-zinc-500">
                        Enter between 1 and 120 months.
                      </p>
                    </div>

                    <div>
                      <p className="mb-2 block text-sm font-medium text-zinc-300">
                        Total amount
                      </p>
                      <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-lg font-semibold text-zinc-100">
                        {formatMoney(legacyPaymentAmount, server.currency_code)}
                      </div>
                      <p className="mt-2 text-xs text-zinc-500">
                        {formatMoney(
                          Number(server.monthly_fee),
                          server.currency_code,
                        )}{" "}
                        per month
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="payment-method"
                    className="mb-2 block text-sm font-medium text-zinc-300"
                  >
                    Payment method <span className="text-red-400">*</span>
                  </label>

                  <select
                    id="payment-method"
                    value={paymentMethod}
                    onChange={(event) =>
                      onPaymentMethodChange(event.target.value)
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                  >
                    <option value="">Select a payment method</option>
                    {paymentMethods.map((method) => (
                      <option key={method.id} value={method.name}>
                        {method.name}
                      </option>
                    ))}
                  </select>

                  {selectedMethod && (
                    <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <CreditCard
                          size={17}
                          className="shrink-0 text-emerald-400"
                          aria-hidden="true"
                        />
                        <h3 className="text-sm font-semibold text-zinc-100">
                          {selectedMethod.name}
                        </h3>
                      </div>

                      <div className="mt-4 space-y-3">
                        {selectedMethod.account_name && (
                          <div>
                            <p className="text-xs text-zinc-500">
                              Account name
                            </p>
                            <p className="mt-1 break-words text-sm text-zinc-200">
                              {selectedMethod.account_name}
                            </p>
                          </div>
                        )}

                        {selectedMethod.account_number && (
                          <div>
                            <p className="text-xs text-zinc-500">
                              Account number
                            </p>
                            <p className="mt-1 break-all font-mono text-sm text-zinc-200">
                              {selectedMethod.account_number}
                            </p>
                          </div>
                        )}

                        {selectedMethod.payment_link && (
                          <div>
                            <p className="text-xs text-zinc-500">
                              Payment link
                            </p>
                            {safePaymentLink ? (
                              <a
                                href={safePaymentLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 inline-flex items-center gap-1.5 break-all text-sm text-emerald-400 transition hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
                              >
                                Open payment link
                                <ExternalLink size={13} aria-hidden="true" />
                              </a>
                            ) : (
                              <p className="mt-1 break-all text-sm text-zinc-300">
                                {selectedMethod.payment_link}
                              </p>
                            )}
                          </div>
                        )}

                        {selectedMethod.instructions && (
                          <div className="border-t border-zinc-800 pt-3">
                            <p className="text-xs text-zinc-500">
                              Payment instructions
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                              {selectedMethod.instructions}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="payment-receipt"
                    className="mb-2 block text-sm font-medium text-zinc-300"
                  >
                    Payment receipt <span className="text-red-400">*</span>
                  </label>

                  <label
                    htmlFor="payment-receipt"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-900/60 px-5 py-8 text-center transition hover:border-emerald-400/50 hover:bg-zinc-900 focus-within:ring-2 focus-within:ring-emerald-400/50"
                  >
                    {receipt ? (
                      <>
                        <FileImage
                          size={26}
                          className="text-emerald-400"
                          aria-hidden="true"
                        />
                        <span className="mt-3 max-w-full break-all text-sm font-medium text-zinc-100">
                          {receipt.name}
                        </span>
                        <span className="mt-1 text-xs text-zinc-500">
                          {(receipt.size / 1024 / 1024).toFixed(2)} MB · Click
                          to change
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload
                          size={26}
                          className="text-zinc-500"
                          aria-hidden="true"
                        />
                        <span className="mt-3 text-sm font-medium text-zinc-300">
                          Click to upload your receipt screenshot
                        </span>
                        <span className="mt-1 text-xs text-zinc-500">
                          JPG, PNG, or WebP · Maximum 5 MB
                        </span>
                      </>
                    )}
                  </label>

                  <input
                    ref={receiptInputRef}
                    id="payment-receipt"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(event) => {
                      onReceiptChange(event.target.files?.[0] || null);
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="payment-description"
                    className="mb-2 block text-sm font-medium text-zinc-300"
                  >
                    Description{" "}
                    <span className="text-zinc-500">(optional)</span>
                  </label>
                  <textarea
                    id="payment-description"
                    rows={3}
                    maxLength={1000}
                    value={description}
                    onChange={(event) =>
                      onDescriptionChange(event.target.value)
                    }
                    placeholder="Add any details about your payment..."
                    className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                  />
                  <p className="mt-1 text-right text-xs text-zinc-600">
                    {description.length}/1000
                  </p>
                </div>
              </div>

              <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-zinc-800 bg-zinc-950 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-xs leading-5 text-zinc-500">
                  Your payment remains pending until the server owner reviews
                  it.
                </p>

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !canSubmitPayment ||
                    !receipt ||
                    Boolean(receiptError)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <CreditCard size={17} aria-hidden="true" />
                      Submit payment
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
