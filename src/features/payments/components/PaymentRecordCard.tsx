import {
  Check,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  UserRoundX,
  XCircle,
} from "lucide-react";

import { StatusBadge } from "../../../components/ui";
import PaymentInfoItem from "./PaymentInfoItem";
import {
  formatPaymentDate,
  formatPaymentMoney,
  type PaymentRecord,
  type PlayerRecord,
} from "../utils/paymentHelpers";

type PaymentRecordCardProps = {
  payment: PaymentRecord;
  player?: PlayerRecord;
  currency: string;
  busy: boolean;
  receiptLoading: boolean;
  canViewReceipt: boolean;
  canApprove: boolean;
  canReject: boolean;
  onApprove: (payment: PaymentRecord) => void;
  onReject: (payment: PaymentRecord) => void;
  onViewReceipt: (payment: PaymentRecord) => void;
};

function getOfferTypeLabel(type: PaymentRecord["offer_type_snapshot"]) {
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
      return "Legacy membership";
  }
}

function formatOfferDuration(payment: PaymentRecord) {
  const { duration_type_snapshot: type, duration_value_snapshot: value } =
    payment;

  if (!type) return null;
  if (type === "lifetime") return "Lifetime";
  if (!value || value <= 0) return null;

  const unit = type === "days" ? "day" : "month";

  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

function formatCoverageDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) return value;

  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
  }).format(new Date(year, month - 1, day));
}

export default function PaymentRecordCard({
  payment,
  player,
  currency,
  busy,
  receiptLoading,
  canViewReceipt,
  canApprove,
  canReject,
  onApprove,
  onReject,
  onViewReceipt,
}: PaymentRecordCardProps) {
  const canReviewPendingPayment =
    payment.status === "pending" && (canApprove || canReject);

  const isOfferPayment = Boolean(payment.offer_type_snapshot);
  const offerDuration = formatOfferDuration(payment);

  const buyerInput = payment.buyer_input_snapshot?.trim() || "";
  const hasPerUnitPricing = payment.pricing_model_snapshot === "per_unit";

  const hasCustomizationDetails = Boolean(
    buyerInput ||
    (hasPerUnitPricing &&
      (payment.unit_price_snapshot != null ||
        payment.quantity_snapshot != null ||
        payment.unit_label_snapshot)),
  );

  const playerMinecraftUsername =
    player?.minecraft_username ||
    payment.player_minecraft_username_snapshot ||
    "Unknown player";

  const playerDiscordUsername =
    player?.discord_username ?? payment.player_discord_username_snapshot;

  const playerWasDeleted = !payment.player_id;

  const actionButtonClassName =
    "inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-zinc-700 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="break-words text-base font-semibold text-zinc-100">
            {playerMinecraftUsername}
          </h3>

          {playerDiscordUsername && (
            <p className="mt-1 break-words text-sm text-zinc-400">
              Discord: {playerDiscordUsername}
            </p>
          )}

          {playerWasDeleted && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-zinc-500">
              <UserRoundX size={13} aria-hidden="true" />
              Historical player record
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-zinc-700 bg-zinc-800/70 px-2 py-1 text-xs font-medium text-zinc-300">
              {getOfferTypeLabel(payment.offer_type_snapshot)}
            </span>
            <p className="text-xs text-zinc-500">
              Submitted {formatPaymentDate(payment.created_at)}
            </p>
          </div>

          {payment.offer_name_snapshot && (
            <p className="mt-3 break-words text-sm font-medium text-zinc-200">
              {payment.offer_name_snapshot}
            </p>
          )}
        </div>

        <StatusBadge status={payment.status} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-5 border-t border-zinc-800 pt-5 sm:grid-cols-3">
        <PaymentInfoItem
          label="Amount"
          value={formatPaymentMoney(Number(payment.amount), currency)}
        />

        <PaymentInfoItem
          label="Payment method"
          value={payment.payment_method}
        />

        {isOfferPayment ? (
          <>
            {offerDuration && (
              <PaymentInfoItem label="Offer duration" value={offerDuration} />
            )}

            {payment.offer_price_snapshot != null && (
              <PaymentInfoItem
                label="Offer price"
                value={formatPaymentMoney(
                  Number(payment.offer_price_snapshot),
                  currency,
                )}
              />
            )}
          </>
        ) : (
          <>
            {payment.months_purchased != null && (
              <PaymentInfoItem
                label="Months purchased"
                value={`${payment.months_purchased} ${
                  payment.months_purchased === 1 ? "month" : "months"
                }`}
              />
            )}

            {payment.monthly_fee_snapshot != null && (
              <PaymentInfoItem
                label="Monthly fee at payment"
                value={formatPaymentMoney(
                  Number(payment.monthly_fee_snapshot),
                  currency,
                )}
              />
            )}
          </>
        )}

        <PaymentInfoItem
          label="Reference"
          value={payment.payment_reference || "—"}
        />

        {payment.reviewed_at && (
          <PaymentInfoItem
            label="Reviewed"
            value={formatPaymentDate(payment.reviewed_at)}
          />
        )}
      </div>

      {hasCustomizationDetails && (
        <div className="mt-5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div>
            <p className="text-sm font-semibold text-emerald-300">
              Buyer customization
            </p>
            <p className="mt-1 text-xs leading-5 text-zinc-400">
              Details submitted by the player with this purchase.
            </p>
          </div>

          {buyerInput && (
            <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
              <p className="text-xs font-medium text-zinc-500">
                Player&apos;s input
              </p>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-200">
                {buyerInput}
              </p>
            </div>
          )}

          {hasPerUnitPricing && (
            <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3">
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

              {payment.unit_label_snapshot && (
                <PaymentInfoItem
                  label="Unit"
                  value={payment.unit_label_snapshot}
                />
              )}
            </div>
          )}
        </div>
      )}

      {payment.offer_description_snapshot && (
        <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
          <p className="text-xs font-medium text-zinc-500">Offer description</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
            {payment.offer_description_snapshot}
          </p>
        </div>
      )}

      {payment.subscription_period && (
        <div className="mt-5 rounded-lg border border-sky-500/20 bg-sky-500/5 p-4">
          <p className="text-sm font-semibold text-sky-300">
            Subscription period
          </p>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <PaymentInfoItem
              label="Starts"
              value={formatCoverageDate(payment.subscription_period.starts_at)}
            />
            <PaymentInfoItem
              label="Expires"
              value={formatCoverageDate(payment.subscription_period.expires_at)}
            />
          </div>
          <p className="mt-3 text-xs leading-5 text-zinc-400">
            This subscription provides its configured benefit only. It does not
            grant Minecraft server access.
          </p>
        </div>
      )}

      {payment.description && (
        <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
          <p className="text-xs font-medium text-zinc-500">Payment note</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
            {payment.description}
          </p>
        </div>
      )}

      {payment.rejection_reason && (
        <div className="mt-5 rounded-lg border border-red-500/20 bg-red-500/5 p-4">
          <p className="text-xs font-medium text-red-400">Rejection reason</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
            {payment.rejection_reason}
          </p>
        </div>
      )}

      {(canViewReceipt || canReviewPendingPayment) && (
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-5">
          {canViewReceipt && (
            <button
              type="button"
              onClick={() => onViewReceipt(payment)}
              disabled={!payment.receipt_path || receiptLoading}
              className={`${actionButtonClassName} border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-white`}
            >
              {receiptLoading ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <ImageIcon size={16} aria-hidden="true" />
              )}
              View receipt
              {payment.receipt_path && (
                <ExternalLink size={14} aria-hidden="true" />
              )}
            </button>
          )}

          {payment.status === "pending" && canReject && (
            <button
              type="button"
              onClick={() => onReject(payment)}
              disabled={busy}
              className={`${actionButtonClassName} border border-red-500/30 font-semibold text-red-400 hover:bg-red-500/10 focus-visible:ring-red-400/50`}
            >
              {busy ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <XCircle size={16} aria-hidden="true" />
              )}
              Reject
            </button>
          )}

          {payment.status === "pending" && canApprove && (
            <button
              type="button"
              onClick={() => onApprove(payment)}
              disabled={busy}
              className={`${actionButtonClassName} bg-emerald-400 font-semibold text-zinc-950 hover:bg-emerald-300 focus-visible:ring-emerald-400/50`}
            >
              {busy ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Check size={16} aria-hidden="true" />
              )}
              Approve
            </button>
          )}
        </div>
      )}
    </article>
  );
}
