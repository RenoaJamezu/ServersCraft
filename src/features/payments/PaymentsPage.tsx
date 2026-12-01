import { CheckCircle2, Clock, RefreshCw, Wallet, XCircle } from "lucide-react";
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
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <RefreshCw size={18} className="animate-spin" />
          Loading payments...
        </div>
      </div>
    );
  }

  if (!server) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">
        <p className="text-sm text-red-400">
          {error || "Unable to access this server's payments."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Payments</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Review and manage player membership payments for {server.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadPayments(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4">
          <p className="text-sm text-red-400">{error}</p>
          <button
            type="button"
            onClick={() => setError("")}
            className="shrink-0 text-red-400 hover:text-red-300"
            aria-label="Dismiss error"
          >
            <XCircle size={18} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <p className="text-sm text-emerald-400">{success}</p>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="shrink-0 text-emerald-400 hover:text-emerald-300"
            aria-label="Dismiss success message"
          >
            <XCircle size={18} />
          </button>
        </div>
      )}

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

      <section className="space-y-4">
        <PaymentFilters
          search={search}
          onSearchChange={setSearch}
          filter={filter}
          onFilterChange={setFilter}
          counts={counts}
        />

        {filteredPayments.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-5 py-12 text-center">
            <Wallet size={28} className="mx-auto text-zinc-600" />
            <h2 className="mt-3 font-medium text-white">No payments found</h2>
            <p className="mt-1 text-sm text-zinc-500">
              {search.trim()
                ? "Try changing your search or selected filter."
                : filter === "pending"
                  ? "There are no pending payments to review."
                  : "There are no payments in this category yet."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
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
