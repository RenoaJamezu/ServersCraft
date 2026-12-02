import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Wallet,
  XCircle,
} from "lucide-react";
import PaymentFilters from "./components/PaymentFilters";
import PaymentRecordCard from "./components/PaymentRecordCard";
import PaymentStatCard from "./components/PaymentStatCard";
import ReceiptModal from "./components/ReceiptModal";
import { usePayments } from "./hooks/usePayments";

export default function PaymentsPage() {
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

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <LoaderCircle size={21} className="animate-spin text-emerald-400" />
          Loading payments...
        </div>
      </div>
    );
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
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <Link to="/dashboard" className="transition hover:text-zinc-200">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-zinc-300">{server.name}</span>
        <span>/</span>
        <span className="text-zinc-300">Payments</span>
      </div>

      {/* Page heading */}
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

      {/* Notifications */}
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

      {/* Payment statistics */}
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

      {/* Payment records */}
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
                onApprove={(record) => void handleReview(record, "approve")}
                onReject={(record) => void handleReview(record, "reject")}
                onViewReceipt={(record) => void handleViewReceipt(record)}
              />
            ))}
          </div>
        )}
      </section>

      <ReceiptModal receiptUrl={receiptUrl} onClose={() => setReceiptUrl("")} />
    </div>
  );
}
