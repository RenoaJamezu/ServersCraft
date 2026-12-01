import type { FormEvent } from "react";
import {
  AlertCircle,
  CreditCard,
  FileImage,
  LoaderCircle,
  Upload,
} from "lucide-react";
import type {
  PlayerMembership,
  ServerMembershipInfo,
} from "../utils/membershipHelpers";
import { formatMoney } from "../utils/membershipHelpers";

type PaymentFormProps = {
  player: PlayerMembership;
  server: ServerMembershipInfo;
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
  submitError: string;
  submitSuccess: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
};

export default function PaymentForm({
  player,
  server,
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
  submitError,
  submitSuccess,
  onSubmit,
}: PaymentFormProps) {
  const selectedMonths = Number(months);

  const paymentAmount =
    Number.isInteger(selectedMonths) && selectedMonths >= 1
      ? Number(server.monthly_fee) * selectedMonths
      : 0;

  const canSubmitPayment =
    server.payment_enabled &&
    Number(server.monthly_fee) > 0 &&
    player.status === "active" &&
    !hasPendingPayment;

  return (
    <section className="mt-8">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">Submit a payment</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Submit your payment details and upload a screenshot of your receipt.
          Your membership will be updated after the owner approves it.
        </p>
      </div>

      {!server.payment_enabled || Number(server.monthly_fee) <= 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-sm text-zinc-400">
          Payments are currently unavailable for this server.
        </div>
      ) : player.status !== "active" ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-sm text-zinc-400">
          Your player account is not active. Contact the server owner for
          assistance.
        </div>
      ) : hasPendingPayment ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5 text-sm text-amber-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          You already have a payment waiting for owner approval. You can submit
          another payment after it has been reviewed.
        </div>
      ) : (
        <form
          onSubmit={onSubmit}
          className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"
        >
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
                required
                value={months}
                onChange={(event) => onMonthsChange(event.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-400"
              />
              <p className="mt-2 text-xs text-zinc-500">
                Enter between 1 and 120 months.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Total amount
              </label>
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-lg font-semibold text-white">
                {formatMoney(paymentAmount, server.currency_code)}
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                {formatMoney(Number(server.monthly_fee), server.currency_code)}{" "}
                per month
              </p>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="payment-method"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Payment method <span className="text-red-400">*</span>
              </label>
              <input
                id="payment-method"
                type="text"
                required
                maxLength={50}
                value={paymentMethod}
                onChange={(event) => onPaymentMethodChange(event.target.value)}
                placeholder="e.g. GCash, Maya, Bank transfer"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="payment-receipt"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Payment receipt <span className="text-red-400">*</span>
              </label>

              <label
                htmlFor="payment-receipt"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-950/70 px-5 py-8 text-center transition hover:border-emerald-400/50"
              >
                {receipt ? (
                  <>
                    <FileImage size={26} className="text-emerald-400" />
                    <span className="mt-3 max-w-full break-all text-sm font-medium text-white">
                      {receipt.name}
                    </span>
                    <span className="mt-1 text-xs text-zinc-500">
                      {(receipt.size / 1024 / 1024).toFixed(2)} MB · Click to
                      change
                    </span>
                  </>
                ) : (
                  <>
                    <Upload size={26} className="text-zinc-500" />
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
                id="payment-receipt"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                className="sr-only"
                onChange={(event) =>
                  onReceiptChange(event.target.files?.[0] || null)
                }
              />

              {receiptError && (
                <p className="mt-2 text-xs text-red-400">{receiptError}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="payment-description"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Description <span className="text-zinc-500">(optional)</span>
              </label>
              <textarea
                id="payment-description"
                rows={3}
                maxLength={1000}
                value={description}
                onChange={(event) => onDescriptionChange(event.target.value)}
                placeholder="Add any details about your payment..."
                className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400"
              />
              <p className="mt-1 text-right text-xs text-zinc-600">
                {description.length}/1000
              </p>
            </div>
          </div>

          {submitError && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-300">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              {submitError}
            </div>
          )}

          {submitSuccess && (
            <div className="mt-5 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-sm text-emerald-300">
              {submitSuccess}
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-zinc-500">
              Your payment will remain pending until the server owner reviews
              it.
            </p>

            <button
              type="submit"
              disabled={submitting || !canSubmitPayment}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <CreditCard size={17} />
                  Submit payment
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
