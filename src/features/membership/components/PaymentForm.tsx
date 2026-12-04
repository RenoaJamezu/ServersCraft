import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  BellRing,
  CreditCard,
  ExternalLink,
  FileImage,
  LoaderCircle,
  Package,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import type {
  PlayerMembership,
  ServerMembershipInfo,
  ServerOffer,
} from "../utils/membershipHelpers";
import type { ServerPaymentMethod } from "../hooks/useMembership";
import {
  calculateOfferEstimate,
  countLetters,
  formatMoney,
} from "../utils/membershipHelpers";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";

type PaymentFormProps = {
  player: PlayerMembership;
  server: ServerMembershipInfo;
  paymentMethods: ServerPaymentMethod[];
  offers: ServerOffer[];
  hasPendingPayment: boolean;
  months: string;
  onMonthsChange: (value: string) => void;
  selectedOfferId: string;
  onSelectedOfferChange: (value: string) => void;
  buyerInput: string;
  onBuyerInputChange: (value: string) => void;
  quantity: string;
  onQuantityChange: (value: string) => void;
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
    case "perk":
      return "Perk";
    case "product":
      return "Product";
    case "subscription":
      return "Subscription";
  }
}

function getOfferPurchaseNote(offer: ServerOffer) {
  switch (offer.offer_type) {
    case "membership":
      return "One-time payment. Your membership payment becomes active after the server owner approves it.";
    case "subscription":
      return "One-time payment. Your subscription benefit becomes active after owner approval and expires after this fixed duration. It does not grant Minecraft access.";
    case "perk":
    case "product":
      return "One-time payment. The owner will review your payment and handle the purchase after approval.";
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
  if (offer.pricing_model !== "per_unit") {
    return null;
  }

  return `per ${offer.unit_label?.trim() || "unit"}`;
}

export default function PaymentForm({
  player,
  server,
  paymentMethods,
  offers,
  hasPendingPayment,
  months,
  onMonthsChange,
  selectedOfferId,
  onSelectedOfferChange,
  buyerInput,
  onBuyerInputChange,
  quantity,
  onQuantityChange,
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
        if (!submittingRef.current) {
          setIsOpen(false);
        }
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

  const availableOffers = offers.filter(
    (offer) =>
      offer.is_active &&
      (offer.offer_type !== "membership" || !player.membership_is_lifetime),
  );

  const selectedOffer = availableOffers.find(
    (offer) => offer.id === selectedOfferId,
  );

  const selectedMonths = Number(months);

  const legacyPaymentAmount =
    Number.isInteger(selectedMonths) && selectedMonths >= 1
      ? Number(server.monthly_fee) * selectedMonths
      : 0;

  const selectedMethod = paymentMethods.find(
    (method) => method.name === paymentMethod && method.is_enabled,
  );

  const safePaymentLink = getSafePaymentLink(
    selectedMethod?.payment_link ?? null,
  );

  const hasValidSelection = hasOffers
    ? Boolean(selectedOffer)
    : !player.membership_is_lifetime &&
      Number(server.monthly_fee) > 0 &&
      Number.isInteger(selectedMonths) &&
      selectedMonths >= 1 &&
      selectedMonths <= 120;

  const canOpenPayment =
    server.payment_enabled &&
    player.status === "active" &&
    !hasPendingPayment &&
    paymentMethods.length > 0 &&
    Boolean(selectedMethod) &&
    hasValidSelection;

  const letterCount =
    selectedOffer?.pricing_model === "per_unit" &&
    selectedOffer.pricing_input_type === "text"
      ? countLetters(buyerInput.trim())
      : 0;

  const parsedQuantity = Number(quantity);

  const hasValidPerUnitInput =
    !selectedOffer ||
    selectedOffer.pricing_model !== "per_unit" ||
    (selectedOffer.pricing_input_type === "text"
      ? letterCount >= 1 && letterCount <= 10000
      : selectedOffer.pricing_input_type === "quantity"
        ? Number.isInteger(parsedQuantity) &&
          parsedQuantity >= 1 &&
          parsedQuantity <= 10000
        : false);

  const estimatedOfferAmount = selectedOffer
    ? calculateOfferEstimate(selectedOffer, buyerInput, quantity)
    : null;

  const paymentAmount = selectedOffer
    ? estimatedOfferAmount
    : legacyPaymentAmount;

  const canSubmitPayment =
    canOpenPayment &&
    hasValidPerUnitInput &&
    paymentAmount !== null &&
    Number.isFinite(paymentAmount) &&
    paymentAmount > 0;

  const unavailableMessage = !server.payment_enabled
    ? "Payments are currently unavailable for this server."
    : player.status !== "active"
      ? "Your player account is not active. Contact the server owner for assistance."
      : paymentMethods.length === 0
        ? "The server owner hasn't configured any payment methods yet. Please contact the owner for payment instructions."
        : hasOffers && availableOffers.length === 0
          ? "There are no offers available for your account right now."
          : !hasOffers &&
              (player.membership_is_lifetime || Number(server.monthly_fee) <= 0)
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

    if (hasOffers && !selectedOffer) {
      toast.error("Please select an available offer.");
      return;
    }

    if (
      !hasOffers &&
      (!Number.isInteger(selectedMonths) ||
        selectedMonths < 1 ||
        selectedMonths > 120)
    ) {
      toast.error("Enter a membership duration between 1 and 120 months.");
      return;
    }

    if (
      selectedOffer?.pricing_model === "per_unit" &&
      selectedOffer.pricing_input_type === "text" &&
      (letterCount < 1 || letterCount > 10000)
    ) {
      toast.error(
        letterCount === 0
          ? "Please enter the text you want to purchase."
          : "Your text cannot exceed 10,000 letters.",
      );
      return;
    }

    if (
      selectedOffer?.pricing_model === "per_unit" &&
      selectedOffer.pricing_input_type === "quantity" &&
      (!Number.isInteger(parsedQuantity) ||
        parsedQuantity < 1 ||
        parsedQuantity > 10000)
    ) {
      toast.error("Enter a valid quantity between 1 and 10,000.");
      return;
    }

    if (
      paymentAmount === null ||
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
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
        className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"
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
                  ? "Choose an available membership, perk, product, or subscription offer and submit your payment for owner approval."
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
                  Complete the details below to submit your payment.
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
                  <div>
                    <label
                      htmlFor="payment-offer"
                      className="mb-2 block text-sm font-medium text-zinc-300"
                    >
                      Choose an offer <span className="text-red-400">*</span>
                    </label>

                    <select
                      id="payment-offer"
                      value={selectedOfferId}
                      onChange={(event) =>
                        onSelectedOfferChange(event.target.value)
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                    >
                      <option value="">Select an available offer</option>

                      {offers.map((offer) => {
                        const unavailable =
                          !offer.is_active ||
                          (offer.offer_type === "membership" &&
                            player.membership_is_lifetime);

                        return (
                          <option
                            key={offer.id}
                            value={offer.id}
                            disabled={unavailable}
                          >
                            {offer.name} —{" "}
                            {formatMoney(
                              Number(offer.price),
                              server.currency_code,
                            )}
                            {getOfferPriceLabel(offer)
                              ? ` ${getOfferPriceLabel(offer)}`
                              : ""}
                            {unavailable ? " (Unavailable)" : ""}
                          </option>
                        );
                      })}
                    </select>

                    {selectedOffer && (
                      <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex min-w-0 items-start gap-3">
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400"
                              aria-hidden="true"
                            >
                              {(() => {
                                const OfferIcon = getOfferIcon(selectedOffer);
                                return <OfferIcon size={19} />;
                              })()}
                            </div>

                            <div className="min-w-0">
                              <p className="font-semibold text-zinc-100">
                                {selectedOffer.name}
                              </p>
                              <p className="mt-1 text-xs text-zinc-500">
                                {getOfferTypeLabel(selectedOffer)}
                                {getOfferDuration(selectedOffer) && (
                                  <> · {getOfferDuration(selectedOffer)}</>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-lg font-bold text-white">
                              {formatMoney(
                                Number(selectedOffer.price),
                                server.currency_code,
                              )}
                            </p>
                            {getOfferPriceLabel(selectedOffer) && (
                              <p className="mt-0.5 text-xs text-zinc-500">
                                {getOfferPriceLabel(selectedOffer)}
                              </p>
                            )}
                          </div>
                        </div>

                        {selectedOffer.description && (
                          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-400">
                            {selectedOffer.description}
                          </p>
                        )}

                        {selectedOffer.pricing_model === "per_unit" &&
                          selectedOffer.pricing_input_type === "text" && (
                            <div className="mt-4 border-t border-zinc-800 pt-4">
                              <label
                                htmlFor="payment-buyer-input"
                                className="mb-2 block text-sm font-medium text-zinc-300"
                              >
                                Enter your text{" "}
                                <span className="text-red-400">*</span>
                              </label>
                              <input
                                id="payment-buyer-input"
                                type="text"
                                maxLength={2000}
                                value={buyerInput}
                                onChange={(event) =>
                                  onBuyerInputChange(event.target.value)
                                }
                                placeholder="Enter the text you want to purchase..."
                                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                              />
                              <div className="mt-2 flex items-center justify-between gap-3 text-xs">
                                <p className="text-zinc-500">
                                  Spaces, numbers, and punctuation are not
                                  counted.
                                </p>
                                <p
                                  className={
                                    letterCount > 10000
                                      ? "shrink-0 text-red-400"
                                      : "shrink-0 text-zinc-400"
                                  }
                                  aria-live="polite"
                                >
                                  {letterCount} / 10,000 letters
                                </p>
                              </div>
                            </div>
                          )}

                        {selectedOffer.pricing_model === "per_unit" &&
                          selectedOffer.pricing_input_type === "quantity" && (
                            <div className="mt-4 border-t border-zinc-800 pt-4">
                              <label
                                htmlFor="payment-quantity"
                                className="mb-2 block text-sm font-medium text-zinc-300"
                              >
                                Quantity <span className="text-red-400">*</span>
                              </label>
                              <input
                                id="payment-quantity"
                                type="number"
                                min={1}
                                max={10000}
                                step={1}
                                value={quantity}
                                onChange={(event) =>
                                  onQuantityChange(event.target.value)
                                }
                                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                              />
                              <p className="mt-2 text-xs text-zinc-500">
                                Enter a quantity between 1 and 10,000{" "}
                                {selectedOffer.unit_label?.trim() || "units"}.
                              </p>
                            </div>
                          )}

                        <p className="mt-3 border-t border-zinc-800 pt-3 text-xs leading-5 text-zinc-500">
                          {getOfferPurchaseNote(selectedOffer)}
                        </p>
                      </div>
                    )}

                    {player.membership_is_lifetime && (
                      <p className="mt-2 text-xs leading-5 text-zinc-500">
                        Membership offers are unavailable because you already
                        have lifetime membership. You can still purchase
                        available perks, products, and subscriptions.
                      </p>
                    )}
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

                {hasOffers && (
                  <div>
                    <p className="mb-2 block text-sm font-medium text-zinc-300">
                      {selectedOffer?.pricing_model === "per_unit"
                        ? "Estimated total"
                        : "Total amount"}
                    </p>
                    <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-lg font-semibold text-zinc-100">
                      {formatMoney(
                        paymentAmount !== null ? paymentAmount : 0,
                        server.currency_code,
                      )}
                    </div>
                    {selectedOffer?.pricing_model === "per_unit" && (
                      <p className="mt-2 text-xs leading-5 text-zinc-500">
                        {selectedOffer.pricing_input_type === "text"
                          ? `${formatMoney(
                              Number(selectedOffer.price),
                              server.currency_code,
                            )} per letter × ${letterCount} letters`
                          : `${formatMoney(
                              Number(selectedOffer.price),
                              server.currency_code,
                            )} per ${selectedOffer.unit_label?.trim() || "unit"} × ${
                              Number.isInteger(parsedQuantity) &&
                              parsedQuantity > 0
                                ? parsedQuantity
                                : 0
                            }`}
                        . The final amount is calculated and verified by the
                        server.
                      </p>
                    )}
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
                    className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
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
                  disabled={submitting || !canOpenPayment}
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
