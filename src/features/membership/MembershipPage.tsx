import { AlertCircle, RefreshCw } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import MembershipDetails from "./components/MembershipDetails";
import MembershipOverview from "./components/MembershipOverview";
import PaymentForm from "./components/PaymentForm";
import PaymentHistory from "./components/PaymentHistory";
import { useMembership } from "./hooks/useMembership";
import { getTodayInTimezone } from "./utils/membershipHelpers";

export default function MembershipPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const {
    player,
    server,
    payments,
    paymentMethods,
    loading,
    error,
    months,
    setMonths,
    paymentMethod,
    setPaymentMethod,
    description,
    setDescription,
    receipt,
    receiptError,
    submitting,
    submitError,
    submitSuccess,
    receiptUrls,
    openingReceipt,
    handleReceiptChange,
    handleSubmitPayment,
    handleOpenReceipt,
  } = useMembership(serverId);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-emerald-400" />
          <p className="text-sm text-zinc-500">Loading membership...</p>
        </div>
      </div>
    );
  }

  if (error || !server || !player) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-5 py-8 sm:px-8 sm:py-10">
        <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="font-semibold text-red-400">
            {error ? "Unable to load membership" : "Membership unavailable"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "You do not have a player membership for this server."}
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const today = getTodayInTimezone(server.timezone);
  const hasPendingPayment = payments.some(
    (payment) => payment.status === "pending",
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-5 py-8 sm:px-8 sm:py-10">
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link to="/dashboard" className="transition hover:text-zinc-300">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[180px] truncate">{server.name}</span>
          <span aria-hidden="true">/</span>
          <span className="text-zinc-300">Membership</span>
        </nav>

        <div className="border-b border-zinc-800 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            Membership
          </h1>
          <p className="mt-2 text-sm leading-7 text-zinc-400">
            Manage your membership, submit payments, and check your payment
            history.
          </p>
        </div>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Membership overview
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Your current membership status and payment coverage.
          </p>
        </div>

        <MembershipOverview player={player} server={server} today={today} />
      </section>

      <section className="space-y-4 border-t border-zinc-800 pt-6">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Membership details
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Details about your current membership period.
          </p>
        </div>

        <MembershipDetails
          player={player}
          timezone={server.timezone}
          today={today}
        />
      </section>

      <section className="space-y-4 border-t border-zinc-800 pt-6">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">Payments</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Choose a payment method and submit your receipt to renew or extend
            your membership.
          </p>
        </div>

        <PaymentForm
          player={player}
          server={server}
          paymentMethods={paymentMethods}
          hasPendingPayment={hasPendingPayment}
          months={months}
          onMonthsChange={setMonths}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          description={description}
          onDescriptionChange={setDescription}
          receipt={receipt}
          receiptError={receiptError}
          onReceiptChange={handleReceiptChange}
          submitting={submitting}
          submitError={submitError}
          submitSuccess={submitSuccess}
          onSubmit={handleSubmitPayment}
        />
      </section>

      <section className="space-y-4 border-t border-zinc-800 pt-6">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Payment history
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Review your previous membership payment submissions.
          </p>
        </div>

        <PaymentHistory
          payments={payments}
          currency={server.currency_code}
          timezone={server.timezone}
          receiptUrls={receiptUrls}
          openingReceipt={openingReceipt}
          onOpenReceipt={handleOpenReceipt}
        />
      </section>
    </div>
  );
}
