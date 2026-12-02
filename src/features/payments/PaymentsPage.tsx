import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Wallet,
  XCircle,
} from "lucide-react";

import Skeleton from "../../components/ui/Skeleton";
import PaymentFilters from "./components/PaymentFilters";
import PaymentRecordCard from "./components/PaymentRecordCard";
import PaymentStatCard from "./components/PaymentStatCard";
import ReceiptModal from "./components/ReceiptModal";
import { usePayments } from "./hooks/usePayments";
import { formatPaymentMoney, type PaymentRecord } from "./utils/paymentHelpers";

function PaymentsPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-2" />
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-3 w-2" />
        <Skeleton className="h-3 w-16" />
      </div>

      <section className="mt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Skeleton className="h-8 w-36 sm:h-9 sm:w-44" />
            <Skeleton className="mt-3 h-4 w-72 max-w-full" />
          </div>
          <Skeleton className="h-10 w-28 rounded-lg" />
        </div>
      </section>

      <section className="mt-10 border-t border-zinc-800 pt-6">
        <div className="mb-5 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-24 max-w-full" />
                <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
              </div>
              <Skeleton className="mt-4 h-8 w-14" />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 border-t border-zinc-800 pt-6">
        <div className="mb-5 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>

        <Skeleton className="h-[46px] w-full rounded-lg" />

        <div className="mt-4 flex flex-wrap gap-2">
          {["w-24", "w-24", "w-28", "w-24"].map((width, index) => (
            <Skeleton key={index} className={`h-9 ${width} rounded-lg`} />
          ))}
        </div>

        <div className="mt-4 space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <article
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <Skeleton className="h-5 w-36 max-w-full" />
                  <Skeleton className="h-4 w-32 max-w-full" />
                  <Skeleton className="h-3 w-40 max-w-full" />
                </div>
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>

              <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-5 border-t border-zinc-800 pt-5 sm:grid-cols-3">
                {["w-12", "w-28", "w-24", "w-32", "w-20", "w-24"].map(
                  (width, fieldIndex) => (
                    <div key={fieldIndex} className="min-w-0 space-y-2">
                      <Skeleton className="h-3 w-24 max-w-full" />
                      <Skeleton className={`h-4 ${width} max-w-full`} />
                    </div>
                  ),
                )}
              </div>

              {index !== 1 && (
                <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="mt-3 h-4 w-full" />
                  <Skeleton className="mt-2 h-4 w-3/4" />
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-5">
                <Skeleton className="h-10 w-32 rounded-lg" />
                <Skeleton className="h-10 w-24 rounded-lg" />
                <Skeleton className="h-10 w-28 rounded-lg" />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function PaymentsPage() {
  const [paymentToApprove, setPaymentToApprove] =
    useState<PaymentRecord | null>(null);
  const [paymentToReject, setPaymentToReject] = useState<PaymentRecord | null>(
    null,
  );
  const [rejectionReason, setRejectionReason] = useState("");

  const {
    server,
    players,
    filter,
    setFilter,
    search,
    setSearch,
    loading,
    refreshing,
    busyPaymentId,
    error,
    setError,
    success,
    setSuccess,
    receiptUrl,
    setReceiptUrl,
    receiptLoadingId,
    loadPayments,
    counts,
    filteredPayments,
    handleReview,
    handleViewReceipt,
  } = usePayments();

  const isApproving = Boolean(
    paymentToApprove && busyPaymentId === paymentToApprove.id,
  );

  const isRejecting = Boolean(
    paymentToReject && busyPaymentId === paymentToReject.id,
  );

  function closeApprovalDialog() {
    if (isApproving) return;
    setPaymentToApprove(null);
  }

  function closeRejectionDialog() {
    if (isRejecting) return;

    setPaymentToReject(null);
    setRejectionReason("");
  }

  async function submitApproval() {
    if (!paymentToApprove || isApproving) return;

    const succeeded = await handleReview(paymentToApprove, "approve");

    if (succeeded) {
      setPaymentToApprove(null);
    }
  }

  async function submitRejection() {
    if (!paymentToReject || !rejectionReason.trim() || isRejecting) {
      return;
    }

    const succeeded = await handleReview(
      paymentToReject,
      "reject",
      rejectionReason,
    );

    if (succeeded) {
      setPaymentToReject(null);
      setRejectionReason("");
    }
  }

  if (loading) {
    return <PaymentsPageSkeleton />;
  }

  if (!server) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-5">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
            <XCircle size={24} />
          </div>

          <h1 className="mt-5 text-lg font-semibold text-zinc-100">
            Unable to open payments
          </h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "Unable to access this server's payments."}
          </p>

          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <Link to="/dashboard" className="transition hover:text-zinc-200">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-zinc-300">{server.name}</span>
        <span>/</span>
        <span className="text-zinc-300">Payments</span>
      </div>

      <section className="mt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
              Payments
            </h1>
            <p className="mt-2 text-sm leading-6 text-zinc-400">
              Review and manage player membership payments for {server.name}.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadPayments(true)}
            disabled={refreshing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LoaderCircle
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </section>

      {(error || success) && (
        <div className="mt-8 space-y-3">
          {error && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4"
            >
              <p className="text-sm leading-6 text-red-400">{error}</p>
              <button
                type="button"
                onClick={() => setError("")}
                className="shrink-0 text-red-400 transition hover:text-red-300"
                aria-label="Dismiss error"
              >
                <XCircle size={18} />
              </button>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4"
            >
              <p className="text-sm leading-6 text-emerald-400">{success}</p>
              <button
                type="button"
                onClick={() => setSuccess("")}
                className="shrink-0 text-emerald-400 transition hover:text-emerald-300"
                aria-label="Dismiss success message"
              >
                <XCircle size={18} />
              </button>
            </div>
          )}
        </div>
      )}

      <section className="mt-10 border-t border-zinc-800 pt-6">
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-zinc-200">
            Payment overview
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Summary of submitted membership payments.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <PaymentStatCard
            label="Total Payments"
            value={counts.all}
            icon={Wallet}
            iconClassName="text-zinc-400"
          />
          <PaymentStatCard
            label="Pending"
            value={counts.pending}
            icon={Clock}
            iconClassName="text-amber-400"
          />
          <PaymentStatCard
            label="Approved"
            value={counts.approved}
            icon={CheckCircle2}
            iconClassName="text-emerald-400"
          />
          <PaymentStatCard
            label="Rejected"
            value={counts.rejected}
            icon={XCircle}
            iconClassName="text-red-400"
          />
        </div>
      </section>

      <section className="mt-10 border-t border-zinc-800 pt-6">
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-zinc-200">
            Payment records
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Search submissions and review their payment receipts.
          </p>
        </div>

        <PaymentFilters
          search={search}
          onSearchChange={setSearch}
          filter={filter}
          onFilterChange={setFilter}
          counts={counts}
        />

        {filteredPayments.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-5 py-12 text-center">
            <Wallet size={28} className="mx-auto text-zinc-600" />

            <h3 className="mt-4 text-base font-semibold text-zinc-100">
              No payments found
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
              {search.trim()
                ? "Try changing your search or selected filter."
                : filter === "pending"
                  ? "There are no pending payments to review."
                  : "There are no payments in this category yet."}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {filteredPayments.map((payment) => (
              <PaymentRecordCard
                key={payment.id}
                payment={payment}
                player={players[payment.player_id]}
                currency={server.currency_code}
                busy={busyPaymentId === payment.id}
                receiptLoading={receiptLoadingId === payment.id}
                onApprove={(record) => {
                  setError("");
                  setPaymentToApprove(record);
                }}
                onReject={(record) => {
                  setError("");
                  setPaymentToReject(record);
                  setRejectionReason("");
                }}
                onViewReceipt={(record) => void handleViewReceipt(record)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Payment approval confirmation dialog */}
      {paymentToApprove && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeApprovalDialog();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="approve-payment-title"
            className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400">
                <CheckCircle2 size={20} />
              </div>

              <div>
                <h2
                  id="approve-payment-title"
                  className="text-lg font-semibold text-zinc-100"
                >
                  Approve payment
                </h2>

                <p className="mt-1 text-sm leading-6 text-zinc-400">
                  Are you sure you want to approve{" "}
                  <span className="font-semibold text-zinc-200">
                    {players[paymentToApprove.player_id]?.minecraft_username ||
                      "this player's"}
                  </span>
                  's payment of{" "}
                  <span className="font-semibold text-zinc-200">
                    {formatPaymentMoney(
                      Number(paymentToApprove.amount),
                      server.currency_code || "PHP",
                    )}
                  </span>
                  ?
                </p>

                <p className="mt-2 text-xs leading-5 text-zinc-500">
                  Approving this payment will update the player's membership
                  payment status.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isApproving}
                onClick={closeApprovalDialog}
                className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isApproving}
                onClick={() => void submitApproval()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isApproving && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}
                {isApproving ? "Approving..." : "Confirm approval"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment rejection dialog */}
      {paymentToReject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeRejectionDialog();
            }
          }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-payment-title"
            onSubmit={(event) => {
              event.preventDefault();
              void submitRejection();
            }}
            className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                <XCircle size={20} />
              </div>

              <div>
                <h2
                  id="reject-payment-title"
                  className="text-lg font-semibold text-zinc-100"
                >
                  Reject payment
                </h2>

                <p className="mt-1 text-sm leading-6 text-zinc-400">
                  You're rejecting{" "}
                  <span className="font-semibold text-zinc-200">
                    {players[paymentToReject.player_id]?.minecraft_username ||
                      "this player's"}
                  </span>
                  's payment of{" "}
                  <span className="font-semibold text-zinc-200">
                    {formatPaymentMoney(
                      Number(paymentToReject.amount),
                      server.currency_code || "PHP",
                    )}
                  </span>
                  . The player will receive your reason.
                </p>
              </div>
            </div>

            <label
              htmlFor="payment-rejection-reason"
              className="mt-6 block text-sm font-medium text-zinc-200"
            >
              Reason for rejection
            </label>

            <textarea
              id="payment-rejection-reason"
              value={rejectionReason}
              onChange={(event) =>
                setRejectionReason(event.target.value.slice(0, 500))
              }
              placeholder="Explain why this payment is being rejected..."
              rows={4}
              maxLength={500}
              autoFocus
              disabled={isRejecting}
              required
              className="mt-2 w-full resize-y rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-3 text-sm leading-6 text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-red-400 focus:ring-2 focus:ring-red-400/10 disabled:opacity-60"
            />

            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-zinc-500">A reason is required.</p>
              <p className="text-xs tabular-nums text-zinc-500">
                {rejectionReason.length}/500
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isRejecting}
                onClick={closeRejectionDialog}
                className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isRejecting || !rejectionReason.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRejecting && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}
                {isRejecting ? "Rejecting..." : "Confirm rejection"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ReceiptModal receiptUrl={receiptUrl} onClose={() => setReceiptUrl("")} />
    </div>
  );
}
