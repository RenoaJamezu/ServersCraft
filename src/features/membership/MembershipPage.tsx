import { Link, useParams } from "react-router-dom";
import MembershipDetails from "./components/MembershipDetails";
import MembershipOverview from "./components/MembershipOverview";
import PaymentForm from "./components/PaymentForm";
import PaymentHistory from "./components/PaymentHistory";
import { useMembership } from "./hooks/useMembership";
import { getTodayInTimezone } from "./utils/membershipHelpers";
import Skeleton from "../../components/ui/Skeleton";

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
      <div className="mx-auto max-w-5xl space-y-8 px-5 py-8 sm:px-8 sm:py-10">
        {/* Header */}
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-2" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-2" />
            <Skeleton className="h-3 w-20" />
          </div>

          <div className="border-b border-zinc-800 pb-6">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="mt-3 h-4 w-full max-w-lg" />
            <Skeleton className="mt-2 h-4 w-full max-w-md" />
          </div>
        </div>

        {/* Membership overview */}
        <section className="space-y-4">
          <div>
            <Skeleton className="h-5 w-48" />
            <Skeleton className="mt-2 h-4 w-72 max-w-full" />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 lg:col-span-2">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-3">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
                <Skeleton className="h-11 w-11 rounded-xl" />
              </div>

              <Skeleton className="mt-5 h-4 w-full max-w-md" />

              <div className="mt-7 border-t border-zinc-800 pt-6">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="mt-2 h-9 w-36" />
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
              <Skeleton className="h-11 w-11 rounded-xl" />
              <Skeleton className="mt-5 h-4 w-36" />
              <Skeleton className="mt-3 h-6 w-24" />
              <Skeleton className="mt-3 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-4/5" />
            </div>
          </div>
        </section>

        {/* Membership details */}
        <section className="space-y-4 border-t border-zinc-800 pt-6">
          <div>
            <Skeleton className="h-5 w-44" />
            <Skeleton className="mt-2 h-4 w-72 max-w-full" />
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
              >
                <Skeleton className="h-4 w-36" />
                <Skeleton className="mt-4 h-7 w-32" />
              </div>
            ))}
          </div>
        </section>

        {/* Payment submission */}
        <section className="space-y-4 border-t border-zinc-800 pt-6">
          <div>
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-2 h-4 w-full max-w-lg" />
            <Skeleton className="mt-2 h-4 w-full max-w-md" />
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-4 w-full max-w-sm" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </div>

              <Skeleton className="h-10 w-full rounded-lg sm:w-36" />
            </div>
          </div>
        </section>

        {/* Payment history */}
        <section className="space-y-4 border-t border-zinc-800 pt-6">
          <div>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-2 h-4 w-full max-w-lg" />
          </div>

          <div className="mt-8 space-y-4">
            <div>
              <Skeleton className="h-6 w-36" />
              <Skeleton className="mt-2 h-4 w-full max-w-md" />
            </div>

            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40">
              <div className="overflow-x-auto">
                <div className="min-w-[720px]">
                  <div className="grid grid-cols-5 gap-4 border-b border-zinc-800 bg-zinc-950/50 px-5 py-4">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Skeleton key={index} className="h-3 w-16" />
                    ))}
                  </div>

                  {Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-5 items-center gap-4 border-b border-zinc-800 px-5 py-5 last:border-b-0"
                    >
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-6 w-20 rounded-full" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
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
            {error || "You're the owner of this server."}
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
