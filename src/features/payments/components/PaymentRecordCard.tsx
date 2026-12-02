import {
  Check,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  XCircle,
} from "lucide-react";
import StatusBadge from "./StatusBadge";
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

  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-zinc-700 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="break-words text-base font-semibold text-zinc-100">
            {player?.minecraft_username || "Unknown player"}
          </h3>

          {player?.discord_username && (
            <p className="mt-1 break-words text-sm text-zinc-400">
              Discord: {player.discord_username}
            </p>
          )}

          <p className="mt-2 text-xs text-zinc-500">
            Submitted {formatPaymentDate(payment.created_at)}
          </p>
        </div>

        <StatusBadge status={payment.status} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-5 border-t border-zinc-800 pt-5 sm:grid-cols-3">
        <PaymentInfoItem
          label="Amount"
          value={formatPaymentMoney(Number(payment.amount), currency)}
        />
        <PaymentInfoItem
          label="Months purchased"
          value={`${payment.months_purchased} ${
            payment.months_purchased === 1 ? "month" : "months"
          }`}
        />
        <PaymentInfoItem
          label="Payment method"
          value={payment.payment_method}
        />
        <PaymentInfoItem
          label="Monthly fee at payment"
          value={formatPaymentMoney(
            Number(payment.monthly_fee_snapshot),
            currency,
          )}
        />
        <PaymentInfoItem label="Reference" value={payment.payment_reference} />
        {payment.reviewed_at && (
          <PaymentInfoItem
            label="Reviewed"
            value={formatPaymentDate(payment.reviewed_at)}
          />
        )}
      </div>

      {payment.description && (
        <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
          <p className="text-xs font-medium text-zinc-500">Description</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
            {payment.description}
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
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {receiptLoading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <ImageIcon size={16} />
              )}
              View receipt
              {payment.receipt_path && <ExternalLink size={14} />}
            </button>
          )}

          {payment.status === "pending" && canReject && (
            <button
              type="button"
              onClick={() => onReject(payment)}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3.5 py-2.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <XCircle size={16} />
              )}
              Reject
            </button>
          )}

          {payment.status === "pending" && canApprove && (
            <button
              type="button"
              onClick={() => onApprove(payment)}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-3.5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Check size={16} />
              )}
              Approve
            </button>
          )}
        </div>
      )}
    </article>
  );
}
