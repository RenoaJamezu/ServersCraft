import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CreditCard,
  ExternalLink,
  FileImage,
  LoaderCircle,
  Upload,
  X,
} from "lucide-react";
import type {
  PlayerMembership,
  ServerMembershipInfo,
} from "../utils/membershipHelpers";
import type { ServerPaymentMethod } from "../hooks/useMembership";
import { formatMoney } from "../utils/membershipHelpers";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";

type PaymentFormProps = {
  player: PlayerMembership;
  server: ServerMembershipInfo;
  paymentMethods: ServerPaymentMethod[];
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

function getSafePaymentLink(value: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function PaymentForm({
  player,
  server,
  paymentMethods,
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
  const [isOpen, setIsOpen] = useState(false);

  useBodyScrollLock(isOpen);

  const previousSubmitSuccess = useRef(submitSuccess);

  useEffect(() => {
    const wasSuccessful = previousSubmitSuccess.current;

    if (isOpen && !wasSuccessful && submitSuccess) {
      setIsOpen(false);
    }

    previousSubmitSuccess.current = submitSuccess;
  }, [submitSuccess, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) {
        setIsOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting]);

  const selectedMonths = Number(months);

  const paymentAmount =
    Number.isInteger(selectedMonths) && selectedMonths >= 1
      ? Number(server.monthly_fee) * selectedMonths
      : 0;

  const selectedMethod = paymentMethods.find(
    (method) => method.name === paymentMethod && method.is_enabled,
  );

  const safePaymentLink = getSafePaymentLink(
    selectedMethod?.payment_link ?? null,
  );

  const canSubmitPayment =
    server.payment_enabled &&
    Number(server.monthly_fee) > 0 &&
    player.status === "active" &&
    !hasPendingPayment &&
    paymentMethods.length > 0 &&
    Boolean(selectedMethod);

  const unavailableMessage =
    !server.payment_enabled || Number(server.monthly_fee) <= 0
      ? "Payments are currently unavailable for this server."
      : player.status !== "active"
        ? "Your player account is not active. Contact the server owner for assistance."
        : paymentMethods.length === 0
          ? "The server owner hasn't configured any payment methods yet. Please contact the owner for payment instructions."
          : null;

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    await onSubmit(event);
  }

  return (
    <>
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10">
              <CreditCard size={19} className="text-emerald-400" />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Submit a payment
              </h3>
              <p className="mt-1 text-sm leading-6 text-zinc-400">
                Pay your membership fee and upload your receipt for owner
                approval.
              </p>
              <p className="mt-2 text-xs text-zinc-500">
                {formatMoney(Number(server.monthly_fee), server.currency_code)}{" "}
                per month
              </p>
            </div>
          </div>

          {canSubmitPayment && (
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:w-auto"
            >
              <CreditCard size={16} />
              Submit payment
            </button>
          )}
        </div>

        {hasPendingPayment && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm leading-6 text-amber-300">
            <LoaderCircle
              size={17}
              className="mt-0.5 shrink-0 animate-spin text-amber-400"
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
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-zinc-500" />
            {unavailableMessage}
          </div>
        )}

        {submitError && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            {submitError}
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
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-modal-title"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-800 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="payment-modal-title"
                  className="text-lg font-semibold text-zinc-100"
                >
                  Submit a payment
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Complete the details below to submit your membership payment.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={submitting}
                aria-label="Close payment form"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="min-h-0 flex-1 overflow-y-auto"
            >
              <div className="space-y-5 p-5 sm:p-6">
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
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                    />
                    <p className="mt-2 text-xs text-zinc-500">
                      Enter between 1 and 120 months.
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-zinc-300">
                      Total amount
                    </label>
                    <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-lg font-semibold text-zinc-100">
                      {formatMoney(paymentAmount, server.currency_code)}
                    </div>
                    <p className="mt-2 text-xs text-zinc-500">
                      {formatMoney(
                        Number(server.monthly_fee),
                        server.currency_code,
                      )}{" "}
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

                    <select
                      id="payment-method"
                      required
                      value={paymentMethod}
                      onChange={(event) =>
                        onPaymentMethodChange(event.target.value)
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                    >
                      <option value="" disabled>
                        Select a payment method
                      </option>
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
                                  className="mt-1 inline-flex items-center gap-1.5 break-all text-sm text-emerald-400 transition hover:text-emerald-300"
                                >
                                  Open payment link
                                  <ExternalLink size={13} />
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

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="payment-receipt"
                      className="mb-2 block text-sm font-medium text-zinc-300"
                    >
                      Payment receipt <span className="text-red-400">*</span>
                    </label>

                    <label
                      htmlFor="payment-receipt"
                      className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-900/60 px-5 py-8 text-center transition hover:border-emerald-400/50 hover:bg-zinc-900"
                    >
                      {receipt ? (
                        <>
                          <FileImage size={26} className="text-emerald-400" />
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
                      <p className="mt-2 text-xs text-red-400">
                        {receiptError}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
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

                {submitError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-300">
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    {submitError}
                  </div>
                )}

                {submitSuccess && (
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-sm text-emerald-300">
                    {submitSuccess}
                  </div>
                )}
              </div>

              <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-zinc-800 bg-zinc-950 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-xs leading-5 text-zinc-500">
                  Your payment remains pending until the server owner reviews
                  it.
                </p>

                <button
                  type="submit"
                  disabled={submitting || !canSubmitPayment}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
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
          </div>
        </div>
      )}
    </>
  );
}
