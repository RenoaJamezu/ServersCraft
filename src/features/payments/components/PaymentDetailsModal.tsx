import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";
import { ExternalLink, ImageIcon, Loader2, X } from "lucide-react";
import PaymentInfoItem from "./PaymentInfoItem";
import {
  formatPaymentDate,
  formatPaymentMoney,
  type PaymentRecord,
  type PaymentItemRecord,
  type PlayerRecord,
} from "../utils/paymentHelpers";

type PaymentDetailsRecord = PaymentRecord & {
  items?: PaymentItemRecord[];
  reviewed_by_username?: string | null;
};

type PaymentDetailsModalProps = {
  payment: PaymentDetailsRecord;
  player?: PlayerRecord;
  currency: string;
  receiptUrl: string;
  receiptLoading: boolean;
  canViewReceipt: boolean;
  onViewReceipt: (payment: PaymentRecord) => void;
  onClose: () => void;
};

function formatOfferType(type: PaymentItemRecord["offer_type_snapshot"]) {
  switch (type) {
    case "membership":
      return "Membership";
    case "subscription":
      return "Subscription";
    case "perk":
      return "Perk";
    case "product":
      return "Product";
    default:
      return "Offer";
  }
}

function formatDuration(
  type: PaymentItemRecord["duration_type_snapshot"],
  value: number | null,
) {
  if (!type) return "No fixed duration";
  if (type === "lifetime") return "Lifetime";
  if (!value) return "—";

  const unit = type === "days" ? "day" : "month";
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

function formatCoverageDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) {
    return formatPaymentDate(value);
  }

  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
  }).format(new Date(year, month - 1, day));
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
      {children}
    </section>
  );
}

function DetailCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      {children}
    </div>
  );
}

export default function PaymentDetailsModal({
  payment,
  player,
  currency,
  receiptUrl,
  receiptLoading,
  canViewReceipt,
  onViewReceipt,
  onClose,
}: PaymentDetailsModalProps) {
  useBodyScrollLock(true);

  const items = payment.items ?? [];
  const isMultiOfferCheckout = payment.checkout_type === "offer_checkout";

  const minecraftUsername =
    player?.minecraft_username ||
    payment.player_minecraft_username_snapshot ||
    "Unknown player";

  const discordUsername =
    player?.discord_username ??
    payment.player_discord_username_snapshot ??
    null;

  const hasReceipt = Boolean(payment.receipt_path);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/80 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-details-title"
        className="relative my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl sm:max-h-[calc(100dvh-2rem)]"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-zinc-800 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2
              id="payment-details-title"
              className="text-base font-semibold text-zinc-100"
            >
              Payment details
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Review checkout and payment information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
            aria-label="Close payment details"
          >
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-5">
          <Section title="Player information">
            <DetailCard>
              <PaymentInfoItem
                label="Minecraft username"
                value={minecraftUsername}
              />

              {discordUsername && (
                <div className="mt-4">
                  <PaymentInfoItem
                    label="Discord username"
                    value={discordUsername}
                  />
                </div>
              )}

              {!payment.player_id && (
                <p className="mt-3 text-xs text-zinc-500">
                  This is a historical payment. The original player record has
                  been deleted.
                </p>
              )}
            </DetailCard>
          </Section>

          <Section title="Payment information">
            <DetailCard>
              <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                <PaymentInfoItem
                  label="Amount"
                  value={formatPaymentMoney(Number(payment.amount), currency)}
                />
                <PaymentInfoItem
                  label="Payment method"
                  value={payment.payment_method}
                />
                <PaymentInfoItem
                  label="Submitted"
                  value={formatPaymentDate(payment.created_at)}
                />
                <PaymentInfoItem
                  label="Status"
                  value={
                    payment.status.charAt(0).toUpperCase() +
                    payment.status.slice(1)
                  }
                />
                <PaymentInfoItem
                  label="Payment reference"
                  value={payment.payment_reference || "—"}
                />
                {payment.monthly_fee_snapshot != null && (
                  <PaymentInfoItem
                    label="Monthly fee at payment"
                    value={formatPaymentMoney(
                      Number(payment.monthly_fee_snapshot),
                      currency,
                    )}
                  />
                )}
                {payment.months_purchased != null && (
                  <PaymentInfoItem
                    label="Months purchased"
                    value={String(payment.months_purchased)}
                  />
                )}
              </div>

              {payment.description && (
                <div className="mt-5 border-t border-zinc-800 pt-4">
                  <p className="text-xs font-medium text-zinc-500">
                    Payment note
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
                    {payment.description}
                  </p>
                </div>
              )}
            </DetailCard>
          </Section>

          <Section title="Checkout details">
            {isMultiOfferCheckout ? (
              items.length > 0 ? (
                <div className="space-y-3">
                  {items.map((item, index) => (
                    <DetailCard key={item.id}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold text-zinc-100">
                            {item.offer_name_snapshot}
                          </p>
                          <p className="mt-1 text-xs text-zinc-500">
                            {formatOfferType(item.offer_type_snapshot)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-300">
                          Item {index + 1}
                        </span>
                      </div>

                      <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                        <p className="text-xs font-medium text-emerald-300">
                          Offer will be added to
                        </p>
                        <p className="mt-1 break-words text-sm font-semibold text-zinc-100">
                          {item.player_minecraft_username_snapshot ||
                            "Unknown player"}
                        </p>
                        {item.player_discord_username_snapshot && (
                          <p className="mt-1 break-words text-xs text-zinc-400">
                            Discord: {item.player_discord_username_snapshot}
                          </p>
                        )}
                      </div>

                      {item.offer_description_snapshot && (
                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-400">
                          {item.offer_description_snapshot}
                        </p>
                      )}

                      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-zinc-800 pt-4">
                        <PaymentInfoItem
                          label="Unit price"
                          value={formatPaymentMoney(
                            Number(
                              item.unit_price_snapshot ??
                                item.offer_price_snapshot,
                            ),
                            currency,
                          )}
                        />
                        <PaymentInfoItem
                          label="Quantity"
                          value={String(item.quantity_snapshot ?? 1)}
                        />
                        <PaymentInfoItem
                          label="Duration"
                          value={formatDuration(
                            item.duration_type_snapshot,
                            item.duration_value_snapshot,
                          )}
                        />
                        <PaymentInfoItem
                          label="Line total"
                          value={formatPaymentMoney(
                            Number(item.total_price_snapshot),
                            currency,
                          )}
                        />
                      </div>

                      {item.unit_label_snapshot && (
                        <p className="mt-3 text-xs text-zinc-500">
                          Unit: {item.unit_label_snapshot}
                        </p>
                      )}

                      {item.buyer_input_snapshot && (
                        <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                          <p className="text-xs font-medium text-emerald-300">
                            Player customization
                          </p>
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-200">
                            {item.buyer_input_snapshot}
                          </p>
                        </div>
                      )}

                      {item.subscription_period && (
                        <div className="mt-4 rounded-lg border border-sky-500/20 bg-sky-500/5 p-3">
                          <p className="text-xs font-medium text-sky-300">
                            Subscription period
                          </p>
                          <div className="mt-3 grid grid-cols-2 gap-4">
                            <PaymentInfoItem
                              label="Starts"
                              value={formatCoverageDate(
                                item.subscription_period.starts_at,
                              )}
                            />
                            <PaymentInfoItem
                              label="Expires"
                              value={formatCoverageDate(
                                item.subscription_period.expires_at,
                              )}
                            />
                          </div>
                        </div>
                      )}
                    </DetailCard>
                  ))}
                </div>
              ) : (
                <DetailCard>
                  <p className="text-sm text-zinc-400">
                    Checkout item details are unavailable.
                  </p>
                </DetailCard>
              )
            ) : (
              <DetailCard>
                <p className="break-words text-sm font-semibold text-zinc-100">
                  {payment.offer_name_snapshot || "Legacy membership payment"}
                </p>

                {payment.offer_description_snapshot && (
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-400">
                    {payment.offer_description_snapshot}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-zinc-800 pt-4">
                  {payment.offer_type_snapshot && (
                    <PaymentInfoItem
                      label="Offer type"
                      value={formatOfferType(payment.offer_type_snapshot)}
                    />
                  )}
                  {payment.duration_type_snapshot && (
                    <PaymentInfoItem
                      label="Duration"
                      value={formatDuration(
                        payment.duration_type_snapshot,
                        payment.duration_value_snapshot ?? null,
                      )}
                    />
                  )}
                  {payment.unit_price_snapshot != null && (
                    <PaymentInfoItem
                      label="Unit price"
                      value={formatPaymentMoney(
                        Number(payment.unit_price_snapshot),
                        currency,
                      )}
                    />
                  )}
                  {payment.quantity_snapshot != null && (
                    <PaymentInfoItem
                      label="Quantity"
                      value={String(payment.quantity_snapshot)}
                    />
                  )}
                  {payment.offer_price_snapshot != null && (
                    <PaymentInfoItem
                      label="Total"
                      value={formatPaymentMoney(
                        Number(payment.offer_price_snapshot),
                        currency,
                      )}
                    />
                  )}
                </div>

                {payment.unit_label_snapshot && (
                  <p className="mt-3 text-xs text-zinc-500">
                    Unit: {payment.unit_label_snapshot}
                  </p>
                )}

                {payment.buyer_input_snapshot && (
                  <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <p className="text-xs font-medium text-emerald-300">
                      Player customization
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-200">
                      {payment.buyer_input_snapshot}
                    </p>
                  </div>
                )}

                {payment.subscription_period && (
                  <div className="mt-4 rounded-lg border border-sky-500/20 bg-sky-500/5 p-3">
                    <p className="text-xs font-medium text-sky-300">
                      Subscription period
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-4">
                      <PaymentInfoItem
                        label="Starts"
                        value={formatCoverageDate(
                          payment.subscription_period.starts_at,
                        )}
                      />
                      <PaymentInfoItem
                        label="Expires"
                        value={formatCoverageDate(
                          payment.subscription_period.expires_at,
                        )}
                      />
                    </div>
                  </div>
                )}
              </DetailCard>
            )}
          </Section>

          <Section title="Payment receipt">
            <DetailCard>
              {!canViewReceipt ? (
                <p className="text-sm text-zinc-400">
                  You don't have permission to view this receipt.
                </p>
              ) : !hasReceipt ? (
                <p className="text-sm text-zinc-400">
                  No receipt was attached to this payment.
                </p>
              ) : receiptUrl ? (
                <div className="space-y-3">
                  <div className="flex justify-end">
                    <a
                      href={receiptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300 transition hover:text-emerald-200"
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      Open full size
                    </a>
                  </div>
                  <div className="flex max-h-[55dvh] min-h-32 items-center justify-center overflow-hidden rounded-lg bg-zinc-950 p-2">
                    <img
                      src={receiptUrl}
                      alt="Submitted payment receipt"
                      className="max-h-[50dvh] max-w-full rounded-md object-contain"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 py-4 text-center">
                  <ImageIcon
                    size={24}
                    className="text-zinc-500"
                    aria-hidden="true"
                  />
                  <p className="text-sm text-zinc-400">
                    Load the submitted receipt to review the payment proof.
                  </p>
                  <button
                    type="button"
                    onClick={() => onViewReceipt(payment)}
                    disabled={receiptLoading}
                    className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {receiptLoading ? (
                      <Loader2
                        size={15}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <ImageIcon size={15} aria-hidden="true" />
                    )}
                    {receiptLoading ? "Loading receipt..." : "Load receipt"}
                  </button>
                </div>
              )}
            </DetailCard>
          </Section>

          <Section title="Review information">
            <DetailCard>
              {payment.reviewed_at ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                  <PaymentInfoItem
                    label="Reviewed by"
                    value={payment.reviewed_by_username || "Unknown reviewer"}
                  />
                  <PaymentInfoItem
                    label="Review date"
                    value={formatPaymentDate(payment.reviewed_at)}
                  />
                  <PaymentInfoItem
                    label="Review result"
                    value={
                      payment.status === "approved" ? "Approved" : "Rejected"
                    }
                  />
                </div>
              ) : (
                <p className="text-sm text-zinc-400">
                  This payment has not been reviewed yet.
                </p>
              )}

              {payment.rejection_reason && (
                <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                  <p className="text-xs font-medium text-red-400">
                    Rejection reason
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
                    {payment.rejection_reason}
                  </p>
                </div>
              )}
            </DetailCard>
          </Section>
        </div>

        <footer className="flex shrink-0 justify-end border-t border-zinc-800 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
          >
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}
