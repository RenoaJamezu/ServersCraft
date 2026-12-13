
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Wallet,
  XCircle,
} from "lucide-react";

import Skeleton from "../../components/ui/Skeleton";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import PageError from "../../components/ui/PageError";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import PaymentFilters from "./components/PaymentFilters";
import PaymentRecordCard from "./components/PaymentRecordCard";
import PaymentStatCard from "./components/PaymentStatCard";
import PaymentDetailsModal from "./components/PaymentDetailsModal";
import ReceiptModal from "./components/ReceiptModal";
import { usePayments } from "./hooks/usePayments";
import { formatPaymentMoney, type PaymentRecord } from "./utils/paymentHelpers";

const PAGE_SIZE = 8;

function PaymentsPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-16" />
        </nav>

        <div className="border-b border-zinc-800 pb-6">
          <div className="flex items-center gap-2">
            <Skeleton className="h-[18px] w-[18px] rounded" />
            <Skeleton className="h-8 w-36 sm:h-9 sm:w-44" />
          </div>
          <Skeleton className="mt-3 h-4 w-72 max-w-full" />
        </div>
      </div>

      <section className="border-t border-zinc-800 pt-6">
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

      <section className="border-t border-zinc-800 pt-6">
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

function getApprovalDescription(
  payment: PaymentRecord,
  playerName: string,
  currency: string,
) {
  const amount = formatPaymentMoney(Number(payment.amount), currency);
  const paymentSummary = `Are you sure you want to approve ${playerName}'s payment of ${amount}`;

  if (payment.checkout_type === "offer_checkout") {
    return `${paymentSummary}? Approval processes each purchased offer independently. Membership approval through this checkout does not automatically grant Minecraft game access.`;
  }

  const offerName = payment.offer_name_snapshot || payment.offer_type_snapshot;

  switch (payment.offer_type_snapshot) {
    case "subscription":
      return `${paymentSummary} for ${offerName}? Approval activates the subscription benefit for its configured duration. It does not grant Minecraft server access.`;

    case "perk":
    case "product":
      return `${paymentSummary} for ${offerName}? Approval confirms the purchase as fulfilled.`;

    case "membership":
      return `${paymentSummary} for ${offerName}? Approval updates the player's membership coverage and payment status.`;

    default:
      return `${paymentSummary}? Approval updates the player's membership coverage and payment status.`;
  }
}

export default function PaymentsPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const [paymentToApprove, setPaymentToApprove] =
    useState<PaymentRecord | null>(null);
  const [paymentToReject, setPaymentToReject] =
    useState<PaymentRecord | null>(null);
  const [selectedPayment, setSelectedPayment] =
    useState<PaymentRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [page, setPage] = useState(1);

  const {
    server,
    players,
    filter,
    setFilter,
    search,
    setSearch,
    loading,
    busyPaymentId,
    error,
    setError,
    receiptUrl,
    setReceiptUrl,
    receiptLoadingId,
    counts,
    filteredPayments,
    canViewReceipt,
    canApprove,
    canReject,
    handleReview,
    handleViewReceipt,
  } = usePayments();

  const totalPages = Math.ceil(filteredPayments.length / PAGE_SIZE);
  const safePage = Math.min(page, Math.max(totalPages, 1));
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedPayments = filteredPayments.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage);
    }
  }, [page, safePage]);

  const isApproving = Boolean(
    paymentToApprove && busyPaymentId === paymentToApprove.id,
  );

  const isRejecting = Boolean(
    paymentToReject && busyPaymentId === paymentToReject.id,
  );

  const selectedReceiptLoading = Boolean(
    selectedPayment && receiptLoadingId === selectedPayment.id,
  );

  function getPlayer(payment: PaymentRecord) {
    return payment.player_id ? players[payment.player_id] : players[payment.id];
  }

  function closeApprovalDialog() {
    if (isApproving) return;
    setPaymentToApprove(null);
  }

  function closeRejectionDialog() {
    if (isRejecting) return;
    setPaymentToReject(null);
    setRejectionReason("");
  }

  function closeDetailsModal() {
    setSelectedPayment(null);
    setReceiptUrl("");
  }

  function openPaymentDetails(payment: PaymentRecord) {
    setError("");
    setReceiptUrl("");
    setSelectedPayment(payment);

    if (canViewReceipt && payment.receipt_path) {
      void handleViewReceipt(payment);
    }
  }

  async function submitApproval() {
    if (!paymentToApprove || isApproving || !canApprove) return;

    const succeeded = await handleReview(paymentToApprove, "approve");

    if (succeeded) setPaymentToApprove(null);
  }

  async function submitRejection() {
    if (
      !paymentToReject ||
      !rejectionReason.trim() ||
      isRejecting ||
      !canReject
    ) {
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

  if (loading) return <PaymentsPageSkeleton />;

  if (!server) {
    return (
      <PageError
        title="Unable to open payments"
        description={error || "Unable to access this server's payments."}
        serverId={serverId}
      />
    );
  }

  const firstItem = filteredPayments.length > 0 ? startIndex + 1 : 0;
  const lastItem = Math.min(startIndex + PAGE_SIZE, filteredPayments.length);

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link to="/dashboard" className="transition hover:text-zinc-300">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-zinc-300">{server.name}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-zinc-300">
            Payments
          </span>
        </nav>

        <div className="border-b border-zinc-800 pb-6">
          <div className="flex items-center gap-2">
            <Wallet size={18} className="shrink-0 text-emerald-400" />
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Payments
            </h1>
          </div>
          <p className="mt-2 text-sm leading-7 text-zinc-400">
            Review and manage player payments for memberships, subscriptions,
            perks, and products in {server.name}.
          </p>
        </div>
      </div>

      {error && (
        <div>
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
        </div>
      )}

      <section className="border-t border-zinc-800 pt-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-zinc-200">
            Payment overview
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Summary of all submitted player payments.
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

      <section className="border-t border-zinc-800 pt-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-zinc-200">
            Payment records
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Search submissions, inspect offer details, and review payment
            receipts.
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
          <div className="mt-4 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 px-5 py-12 text-center">
            <Wallet
              size={28}
              aria-hidden="true"
              className="mx-auto text-zinc-600"
            />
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
            {paginatedPayments.map((payment) => (
              <PaymentRecordCard
                key={payment.id}
                payment={payment}
                player={getPlayer(payment)}
                currency={server.currency_code}
                busy={busyPaymentId === payment.id}
                receiptLoading={receiptLoadingId === payment.id}
                canViewReceipt={canViewReceipt}
                canApprove={canApprove}
                canReject={canReject}
                onApprove={(record) => {
                  if (!canApprove) return;
                  setError("");
                  setPaymentToApprove(record);
                }}
                onReject={(record) => {
                  if (!canReject) return;
                  setError("");
                  setPaymentToReject(record);
                  setRejectionReason("");
                }}
                onViewReceipt={(record) => {
                  if (selectedPayment) return;
                  void handleViewReceipt(record);
                }}
                onViewDetails={openPaymentDetails}
              />
            ))}

            {totalPages > 1 && (
              <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-xs text-zinc-500">
                  Showing{" "}
                  <span className="font-medium tabular-nums text-zinc-300">
                    {firstItem}–{lastItem}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium tabular-nums text-zinc-300">
                    {filteredPayments.length}
                  </span>{" "}
                  payments
                </p>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
                    disabled={safePage === 1}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={14} aria-hidden="true" />
                    Previous
                  </button>

                  <span
                    aria-live="polite"
                    className="min-w-[76px] text-center text-xs tabular-nums text-zinc-500"
                  >
                    Page {safePage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(totalPages, current + 1),
                      )
                    }
                    disabled={safePage === totalPages}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {paymentToApprove && (
        <ConfirmDialog
          title="Approve payment"
          description={getApprovalDescription(
            paymentToApprove,
            getPlayer(paymentToApprove)?.minecraft_username ||
            paymentToApprove.player_minecraft_username_snapshot ||
            "this player",
            server.currency_code || "PHP",
          )}
          confirmLabel="Confirm approval"
          variant="primary"
          icon={CheckCircle2}
          busy={isApproving}
          onCancel={closeApprovalDialog}
          onConfirm={() => void submitApproval()}
        />
      )}

      {paymentToReject && (
        <ConfirmDialog
          title="Reject payment"
          description={`You're rejecting ${getPlayer(paymentToReject)?.minecraft_username ||
            paymentToReject.player_minecraft_username_snapshot ||
            "this player"
            }'s payment of ${formatPaymentMoney(
              Number(paymentToReject.amount),
              server.currency_code || "PHP",
            )}. The player will receive your reason.`}
          confirmLabel="Confirm rejection"
          variant="danger"
          icon={AlertTriangle}
          busy={isRejecting}
          onCancel={closeRejectionDialog}
          onConfirm={() => void submitRejection()}
        >
          <label
            htmlFor="payment-rejection-reason"
            className="block text-sm font-medium text-zinc-200"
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
            className="mt-2 w-full resize-y rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-sm leading-6 text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-red-400 focus:ring-2 focus:ring-red-400/10 disabled:opacity-60"
          />

          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-xs text-zinc-500">A reason is required.</p>
            <p className="text-xs tabular-nums text-zinc-500">
              {rejectionReason.length}/500
            </p>
          </div>
        </ConfirmDialog>
      )}

      {selectedPayment && (
        <PaymentDetailsModal
          payment={selectedPayment}
          player={getPlayer(selectedPayment)}
          currency={server.currency_code || "PHP"}
          receiptUrl={receiptUrl}
          receiptLoading={selectedReceiptLoading}
          canViewReceipt={canViewReceipt}
          onViewReceipt={(payment) => void handleViewReceipt(payment)}
          onClose={closeDetailsModal}
        />
      )}

      {!selectedPayment && (
        <ReceiptModal
          receiptUrl={receiptUrl}
          onClose={() => setReceiptUrl("")}
        />
      )}
    </div>
  );
}
