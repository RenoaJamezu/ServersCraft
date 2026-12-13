
import { Link, useParams } from "react-router-dom";
import {
  BellRing,
  Clock3,
  CreditCard,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Tag,
} from "lucide-react";

import PaymentForm from "./components/PaymentForm";
import { useMembership } from "./hooks/useMembership";
import { formatMoney } from "./utils/membershipHelpers";
import Skeleton from "../../components/ui/Skeleton";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";

const MAX_CART_ITEMS = 20;

function OffersPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
      <div className="space-y-5 border-b border-zinc-800 pb-6">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-24" />
        </div>

        <div>
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-3 h-4 w-full max-w-lg" />
          <Skeleton className="mt-2 h-4 w-3/4 max-w-md" />
        </div>
      </div>

      <section className="mt-6 space-y-4">
        <div>
          <Skeleton className="h-5 w-36" />
          <Skeleton className="mt-2 h-4 w-64 max-w-full" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-4/5" />
              <div className="mt-4 flex items-end justify-between gap-3 border-t border-zinc-800 pt-3">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-6 w-24" />
                </div>
                <Skeleton className="h-9 w-28 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 border-t border-zinc-800 pt-6">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="mt-2 h-4 w-72 max-w-full" />
        <Skeleton className="mt-5 h-48 w-full rounded-xl" />
      </section>
    </div>
  );
}

function getOfferTypeDetails(type: string) {
  switch (type) {
    case "membership":
      return {
        label: "Membership",
        description:
          "Grants Minecraft server membership for the configured duration after payment approval.",
        icon: ShieldCheck,
      };
    case "subscription":
      return {
        label: "Subscription",
        description:
          "Activates a separate server benefit for a limited period after payment approval. It does not grant Minecraft game access.",
        icon: BellRing,
      };
    case "product":
      return {
        label: "Product",
        description:
          "Purchase a server product. It is fulfilled when your payment is approved.",
        icon: Package,
      };
    case "perk":
      return {
        label: "Perk",
        description:
          "Purchase an additional server benefit. It does not change your membership duration.",
        icon: Tag,
      };
    default:
      return {
        label: "Offer",
        description: "An offer provided by this server.",
        icon: CreditCard,
      };
  }
}

function getOfferDurationLabel(
  durationType: string | null,
  durationValue: number | null,
) {
  if (durationType === "lifetime") return "Lifetime";

  if (!durationType || !durationValue) {
    return "No membership duration";
  }

  const unit = durationType === "months" ? "month" : "day";
  const plural = durationValue === 1 ? "" : "s";

  return `${durationValue} ${unit}${plural}`;
}

function getOfferPriceLabel(pricingModel: string, unitLabel: string | null) {
  if (pricingModel !== "per_unit") return null;
  return unitLabel ? `/ ${unitLabel}` : "Per unit";
}

export default function AvailableOffersPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const {
    player,
    server,
    payments,
    paymentMethods,
    offers,
    beneficiaries,
    loading,
    error,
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
    handleReceiptChange,
    handleSubmitPayment,
  } = useMembership(serverId);

  if (loading) {
    return <OffersPageSkeleton />;
  }

  if (error || !server || !player) {
    return (
      <div className={NARROW_PAGE_CLASS_NAME}>
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 sm:p-5">
          <h2 className="font-semibold text-red-400">
            {error ? "Unable to load offers" : "Offers unavailable"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "Your player account could not be found."}
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const hasPendingPayment = payments.some(
    (payment) => payment.status === "pending",
  );

  const availableOffers = offers.filter((offer) => offer.is_active);
  const isAtCartLimit = cartItems.length >= MAX_CART_ITEMS;

  const isPaymentUnavailable =
    hasPendingPayment ||
    !server.payment_enabled ||
    paymentMethods.length === 0;

  const handleIncrease = (offer: (typeof availableOffers)[number]) => {
    const matchingItems = cartItems.filter((item) => item.offerId === offer.id);
    const existingItem = matchingItems[matchingItems.length - 1];

    if (offer.offer_type === "membership") {
      if (isAtCartLimit) return;

      addOfferToCart(offer.id);
      return;
    }

    if (offer.pricing_model === "per_unit") {
      if (!existingItem) {
        if (isAtCartLimit) return;

        addOfferToCart(offer.id);
        return;
      }

      const currentQuantity = Math.max(
        1,
        Number.parseInt(existingItem.quantity, 10) || 1,
      );

      updateCartItem(existingItem.cartItemId, {
        quantity: String(currentQuantity + 1),
      });

      return;
    }

    // Fixed-price offers can be added more than once for different recipients.
    // Each entry has its own beneficiary selection in PaymentForm.
    if (isAtCartLimit) return;

    addOfferToCart(offer.id);
  };

  const handleDecrease = (offer: (typeof availableOffers)[number]) => {
    const matchingItems = cartItems.filter((item) => item.offerId === offer.id);
    const existingItem = matchingItems[matchingItems.length - 1];

    if (!existingItem) return;

    if (
      offer.offer_type !== "membership" &&
      offer.pricing_model === "per_unit"
    ) {
      const currentQuantity = Math.max(
        1,
        Number.parseInt(existingItem.quantity, 10) || 1,
      );

      if (currentQuantity > 1) {
        updateCartItem(existingItem.cartItemId, {
          quantity: String(currentQuantity - 1),
        });
        return;
      }
    }

    removeOfferFromCart(existingItem.cartItemId);
  };

  const getOfferCartCount = (offer: (typeof availableOffers)[number]) => {
    const matchingItems = cartItems.filter((item) => item.offerId === offer.id);

    if (
      offer.offer_type !== "membership" &&
      offer.pricing_model === "per_unit"
    ) {
      return matchingItems.reduce(
        (total, item) =>
          total + Math.max(1, Number.parseInt(item.quantity, 10) || 1),
        0,
      );
    }

    return matchingItems.length;
  };

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <div className="space-y-5 border-b border-zinc-800 pb-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link to="/dashboard" className="transition hover:text-zinc-300">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[180px] truncate">{server.name}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-zinc-300">
            Available Offers
          </span>
        </nav>

        <div>
          <div className="flex items-center gap-2">
            <ShoppingCart
              size={18}
              className="shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Available Offers
            </h1>
          </div>
          <p className="mt-2 text-sm leading-7 text-zinc-400">
            Browse this server&apos;s memberships, perks, products, and
            subscriptions. Add multiple offers for yourself or other players
            to one checkout and submit a single payment for review.
          </p>
        </div>
      </div>

      <section className="mt-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-zinc-100">
              Offers from {server.name}
            </h2>
            <p className="mt-1 text-sm leading-6 text-zinc-400">
              Payment approval is required before your selected offers are
              activated or fulfilled. Each offer can have a different
              recipient.
            </p>
          </div>

          {offers.length > 0 && (
            <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2 text-xs text-zinc-400">
              <ShoppingCart size={14} aria-hidden="true" />
              <span className="tabular-nums">
                {cartItems.length} / {MAX_CART_ITEMS} selected
              </span>
            </div>
          )}
        </div>

        {availableOffers.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-5 py-9 text-center">
            <div className="mx-auto flex size-10 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400">
              <Tag size={18} aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-zinc-100">
              No offers available
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-zinc-400">
              There are currently no active offers available for your account.
              Check again later.
            </p>
          </div>
        ) : (
          <div className="grid items-stretch gap-3 sm:grid-cols-2">
            {availableOffers.map((offer) => {
              const details = getOfferTypeDetails(offer.offer_type);
              const Icon = details.icon;
              const priceLabel = getOfferPriceLabel(
                offer.pricing_model,
                offer.unit_label,
              );

              const cartCount = getOfferCartCount(offer);
              const isInCart = cartCount > 0;
              const isMembership = offer.offer_type === "membership";
              const supportsQuantity =
                !isMembership && offer.pricing_model === "per_unit";

              const canIncrease =
                !isPaymentUnavailable &&
                (supportsQuantity || !isAtCartLimit);

              return (
                <article
                  key={offer.id}
                  className="flex min-w-0 flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700 sm:p-5"
                >
                  <div className="flex min-w-0 items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <Icon
                        size={16}
                        className="shrink-0 text-zinc-400"
                        aria-hidden="true"
                      />
                      <h3 className="truncate text-sm font-semibold text-zinc-100">
                        {offer.name}
                      </h3>
                    </div>

                    <span className="shrink-0 rounded-full border border-zinc-700 bg-zinc-800/70 px-2.5 py-1 text-xs font-medium text-zinc-400">
                      {details.label}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-6 text-zinc-400">
                    {offer.description || details.description}
                  </p>

                  <div className="mt-auto flex items-end justify-between gap-3 border-t border-zinc-800 pt-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <Clock3 size={12} aria-hidden="true" />
                        <span className="truncate">
                          {getOfferDurationLabel(
                            offer.duration_type,
                            offer.duration_value,
                          )}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                        <p className="text-lg font-semibold tracking-tight text-zinc-100">
                          {formatMoney(offer.price, server.currency_code)}
                        </p>
                        {priceLabel && (
                          <span className="text-xs text-zinc-400">
                            {priceLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    {isInCart ? (
                      <div
                        className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-1"
                        aria-label={`${cartCount} ${offer.name} selected`}
                      >
                        <button
                          type="button"
                          onClick={() => handleDecrease(offer)}
                          disabled={isPaymentUnavailable}
                          aria-label={`Remove one ${offer.name}`}
                          className="flex size-7 items-center justify-center rounded-md text-zinc-300 transition hover:bg-zinc-700/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Minus size={14} aria-hidden="true" />
                        </button>

                        <span
                          className="min-w-6 text-center text-sm font-semibold tabular-nums text-emerald-300"
                          aria-live="polite"
                        >
                          {cartCount}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleIncrease(offer)}
                          disabled={!canIncrease}
                          aria-label={`Add one ${offer.name}`}
                          className="flex size-7 items-center justify-center rounded-md text-zinc-300 transition hover:bg-zinc-700/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Plus size={14} aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleIncrease(offer)}
                        disabled={isPaymentUnavailable || isAtCartLimit}
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/70 px-3 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ShoppingCart size={13} aria-hidden="true" />
                        Add to cart
                      </button>
                    )}
                  </div>

                  {isAtCartLimit && !isInCart && (
                    <p className="mt-2 text-xs text-amber-300/80">
                      Checkout limit reached. Remove an offer to add another.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {player.membership_is_lifetime && availableOffers.length > 0 && (
          <p className="text-sm leading-6 text-zinc-400">
            Your account has lifetime membership. You can still purchase a
            membership offer for another eligible player. Recipient
            eligibility is checked during checkout.
          </p>
        )}
      </section>

      <section className="mt-6 space-y-4 border-t border-zinc-800 pt-6">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            {cartItems.length > 0 ? "Review your checkout" : "Payment"}
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-400">
            {cartItems.length > 0
              ? "Your selected offers will be submitted together with one receipt and one payment method."
              : offers.length > 0
                ? "Add one or more offers above to start your checkout."
                : "Complete your membership payment details below."}
          </p>
        </div>

        <PaymentForm
          player={player}
          server={server}
          paymentMethods={paymentMethods}
          offers={availableOffers}
          beneficiaries={beneficiaries}
          cartItems={cartItems}
          onRemoveOfferFromCart={removeOfferFromCart}
          onUpdateCartItem={updateCartItem}
          hasPendingPayment={hasPendingPayment}
          months={months}
          onMonthsChange={setMonths}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          description={description}
          onDescriptionChange={setDescription}
          receipt={receipt}
          receiptError={receiptError}
          onReceiptChange={handleReceiptChange}
          submitting={submitting}
          submitSuccess={submitSuccess}
          onSubmit={handleSubmitPayment}
        />
      </section>
    </div>
  );
}
