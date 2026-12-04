import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Clock3, Package, XCircle } from "lucide-react";
import Skeleton from "../../components/ui/Skeleton";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import { useMembership } from "./hooks/useMembership";
import { usePlayerPurchases } from "./hooks/usePlayerPurchases";
import { formatMoney } from "./utils/membershipHelpers";
import type { PlayerPurchase } from "./hooks/usePlayerPurchases";

function MyPurchasesPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-24" />
        </div>

        <div className="border-b border-zinc-800 pb-6">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-3 h-4 w-full max-w-lg" />
        </div>
      </div>

      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Skeleton className="size-8 shrink-0 rounded-lg" />
                <div className="min-w-0 space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>

            <div className="mt-4 grid gap-3 border-t border-zinc-800 pt-3 sm:grid-cols-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatPurchaseDate(value: string | null, timezone: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  try {
    return new Intl.DateTimeFormat("en", {
      timeZone: timezone || "UTC",
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  }
}

function getPaymentStatusDetails(status: string | undefined) {
  switch (status) {
    case "approved":
      return {
        label: "Approved",
        className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
        icon: CheckCircle2,
      };
    case "rejected":
      return {
        label: "Rejected",
        className: "border-red-500/20 bg-red-500/10 text-red-300",
        icon: XCircle,
      };
    case "pending":
      return {
        label: "Pending review",
        className: "border-amber-500/20 bg-amber-500/10 text-amber-300",
        icon: Clock3,
      };
    default:
      return {
        label: "Unavailable",
        className: "border-zinc-700 bg-zinc-800/70 text-zinc-400",
        icon: Clock3,
      };
  }
}

function getOfferTypeLabel(type: string | null | undefined) {
  if (!type) return "Purchase";

  return type.charAt(0).toUpperCase() + type.slice(1);
}

function PurchaseCard({
  purchase,
  currency,
  timezone,
}: {
  purchase: PlayerPurchase;
  currency: string;
  timezone: string;
}) {
  const payment = purchase.payment;
  const paymentStatus = getPaymentStatusDetails(payment?.status);
  const PaymentStatusIcon = paymentStatus.icon;

  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800/70 text-zinc-300">
            <Package size={16} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-zinc-100">
              {payment?.offer_name_snapshot || "Server purchase"}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              {getOfferTypeLabel(payment?.offer_type_snapshot)}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${paymentStatus.className}`}
        >
          <PaymentStatusIcon size={12} aria-hidden="true" />
          {paymentStatus.label}
        </span>
      </div>

      {payment?.offer_description_snapshot && (
        <p className="mt-3 line-clamp-2 text-xs leading-5 text-zinc-400">
          {payment.offer_description_snapshot}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-zinc-800 pt-3 sm:grid-cols-3">
        <div>
          <p className="text-xs text-zinc-500">Amount paid</p>
          <p className="mt-1 text-sm font-semibold text-zinc-100">
            {payment
              ? formatMoney(Number(payment.amount), currency)
              : "Unavailable"}
          </p>
        </div>

        <div>
          <p className="text-xs text-zinc-500">Payment date</p>
          <p className="mt-1 text-sm text-zinc-300">
            {formatPurchaseDate(
              payment?.created_at ?? purchase.created_at,
              timezone,
            )}
          </p>
        </div>

        <div>
          <p className="text-xs text-zinc-500">Payment method</p>
          <p className="mt-1 text-sm text-zinc-300">
            {payment?.payment_method || "Not available"}
          </p>
        </div>
      </div>

      {!payment && (
        <p className="mt-3 text-xs text-amber-300">
          Payment details are currently unavailable. Contact the server team if
          this purchase doesn't look right.
        </p>
      )}
    </article>
  );
}

export default function MyPurchasesPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const {
    player,
    server,
    loading: membershipLoading,
    error: membershipError,
  } = useMembership(serverId);

  const {
    purchases,
    loading: purchasesLoading,
    error: purchasesError,
  } = usePlayerPurchases(serverId);

  if (membershipLoading || purchasesLoading) {
    return <MyPurchasesPageSkeleton />;
  }

  const error = membershipError || purchasesError;

  if (error || !server || !player) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="font-semibold text-red-400">
            {error ? "Unable to load your purchases" : "Purchases unavailable"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "Your player account could not be found."}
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
          <span className="max-w-[180px] truncate">{server.name}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-zinc-300">
            My Purchases
          </span>
        </nav>

        <div className="border-b border-zinc-800 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            My Purchases
          </h1>
          <p className="mt-2 text-sm leading-7 text-zinc-400">
            View the products and perks you've purchased from this server and
            check their payment approval status.
          </p>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              Purchase history
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Your purchase status updates when the server team reviews your
              payment.
            </p>
          </div>

          <span className="rounded-full border border-zinc-700 bg-zinc-800/70 px-3 py-1 text-xs font-medium text-zinc-400">
            {purchases.length}{" "}
            {purchases.length === 1 ? "purchase" : "purchases"}
          </span>
        </div>

        {purchases.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-5 py-10 text-center">
            <div className="mx-auto flex size-10 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800/70 text-zinc-400">
              <Package size={18} aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-zinc-200">
              No purchases yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-zinc-500">
              Your approved product and perk purchases will appear here.
            </p>
            <Link
              to={`/servers/${serverId}/available-offers`}
              className="mt-4 inline-flex items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800/70 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
            >
              Browse available offers
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {purchases.map((purchase) => (
              <PurchaseCard
                key={purchase.id}
                purchase={purchase}
                currency={server.currency_code}
                timezone={server.timezone}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
