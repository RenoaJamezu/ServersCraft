
import { Link, useParams } from "react-router-dom";
import { History } from "lucide-react";
import Skeleton from "../../components/ui/Skeleton";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import PaymentHistory from "./components/PaymentHistory";
import { useMembership } from "./hooks/useMembership";

function PaymentHistoryPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
      <div className="space-y-5 border-b border-zinc-800 pb-6">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-24" />
        </div>

        <div>
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-3 h-4 w-full max-w-lg" />
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="overflow-x-auto">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-5 gap-4 border-b border-zinc-800 bg-zinc-950/50 px-5 py-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-3 w-16" />
              ))}
            </div>

            {Array.from({ length: 4 }).map((_, index) => (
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
  );
}

function PaymentHistoryError({
  message,
}: {
  message: string;
}) {
  return (
    <div className={`${NARROW_PAGE_CLASS_NAME} flex min-h-[60vh] items-center`}>
      <div className="w-full rounded-xl border border-red-500/20 bg-red-500/5 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-red-300">
          Unable to load payment history
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">{message}</p>
        <Link
          to="/dashboard"
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}

export default function PaymentHistoryPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const {
    player,
    server,
    payments,
    loading,
    error,
    receiptUrls,
    openingReceipt,
    handleOpenReceipt,
  } = useMembership(serverId);

  if (loading) {
    return <PaymentHistoryPageSkeleton />;
  }

  if (error || !server || !player) {
    return (
      <PaymentHistoryError
        message={error || "Your player account could not be found."}
      />
    );
  }

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <div className="space-y-5 border-b border-zinc-800 pb-6">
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
          <span aria-current="page" className="text-zinc-300">
            Payment History
          </span>
        </nav>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <History
                size={18}
                className="shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
                Payment History
              </h1>
            </div>
            <p className="mt-2 text-sm leading-7 text-zinc-400">
              Review your payment submissions, approval status, and uploaded
              receipts.
            </p>
          </div>
        </div>
      </div>

      <section className="mt-6">
        {payments.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 text-center sm:p-8">
            <History
              size={20}
              className="mx-auto text-zinc-500"
              aria-hidden="true"
            />
            <h2 className="mt-3 text-sm font-semibold text-zinc-200">
              No payment history
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">
              Payments you submit to this server will appear here, including
              pending, approved, and rejected submissions.
            </p>
            <Link
              to={`/servers/${serverId}/available-offers`}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
            >
              Browse available offers
            </Link>
          </div>
        ) : (
          <PaymentHistory
            payments={payments}
            currency={server.currency_code}
            timezone={server.timezone}
            receiptUrls={receiptUrls}
            openingReceipt={openingReceipt}
            onOpenReceipt={handleOpenReceipt}
          />
        )}
      </section>
    </div>
  );
}
