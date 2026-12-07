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
  type PaymentItemRecord,
  type PaymentRecord,
  type PlayerRecord,
} from "../utils/paymentHelpers";

type PaymentRecordWithItems = PaymentRecord & {
  items?: PaymentItemRecord[];
};

type PaymentRecordCardProps = {
  payment: PaymentRecordWithItems;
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
  onViewDetails: (payment: PaymentRecord) => void;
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
  onViewDetails,
}: PaymentRecordCardProps) {
  const isMultiOfferCheckout = payment.checkout_type === "offer_checkout";
  const items = payment.items ?? [];

  const canReviewPendingPayment =
    payment.status === "pending" && (canApprove || canReject);

  const playerMinecraftUsername =
    player?.minecraft_username ||
    payment.player_minecraft_username_snapshot ||
    "Unknown player";

  const playerDiscordUsername =
    player?.discord_username ?? payment.player_discord_username_snapshot;

  const playerWasDeleted = !payment.player_id;

  const actionButtonClassName =
    "inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50";

  const checkoutLabel = isMultiOfferCheckout
    ? `Offer checkout · ${items.length || "Multiple"} ${
        items.length === 1 ? "item" : "items"
      }`
    : getOfferTypeLabel(payment.offer_type_snapshot);

  const checkoutDescription = isMultiOfferCheckout
    ? items.map((item) => item.offer_name_snapshot).join(", ")
    : payment.offer_name_snapshot;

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
              {checkoutLabel}
            </span>
            <p className="text-xs text-zinc-500">
              Submitted {formatPaymentDate(payment.created_at)}
            </p>
          </div>

          {checkoutDescription && (
            <p className="mt-3 break-words text-sm font-medium text-zinc-200">
              {checkoutDescription}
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

        {!isMultiOfferCheckout && (
          <>
            {payment.offer_type_snapshot ? (
              <>
                {payment.duration_type_snapshot === "lifetime" && (
                  <PaymentInfoItem label="Offer duration" value="Lifetime" />
                )}

                {payment.duration_type_snapshot &&
                  payment.duration_type_snapshot !== "lifetime" &&
                  payment.duration_value_snapshot != null && (
                    <PaymentInfoItem
                      label="Offer duration"
                      value={`${payment.duration_value_snapshot} ${
                        payment.duration_type_snapshot === "days"
                          ? payment.duration_value_snapshot === 1
                            ? "day"
                            : "days"
                          : payment.duration_value_snapshot === 1
                            ? "month"
                            : "months"
                      }`}
                    />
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
          </>
        )}
      </div>

      {payment.description && (
        <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
          <p className="text-xs font-medium text-zinc-500">Payment note</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
            {payment.description}
          </p>
        </div>
      )}

      {(canViewReceipt || canReviewPendingPayment || true) && (
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-5">
          <button
            type="button"
            onClick={() => onViewDetails(payment)}
            className={`${actionButtonClassName} border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-white`}
          >
            View details
          </button>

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
