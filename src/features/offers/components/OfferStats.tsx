
import { CheckCircle2, CreditCard, Gift, Tags } from "lucide-react";

import Skeleton from "../../../components/ui/Skeleton";
import type { ServerOffer } from "../utils/offerHelpers";

type OfferStatsProps = {
  offers: ServerOffer[];
  loading: boolean;
};

const STAT_ITEMS = [
  {
    label: "Total offers",
    getValue: (offers: ServerOffer[]) => offers.length,
    icon: Tags,
    iconClassName: "text-zinc-400 bg-zinc-800",
  },
  {
    label: "Active offers",
    getValue: (offers: ServerOffer[]) =>
      offers.filter((offer) => offer.is_active).length,
    icon: CheckCircle2,
    iconClassName: "text-emerald-400 bg-emerald-400/10",
  },
  {
    label: "Membership plans",
    getValue: (offers: ServerOffer[]) =>
      offers.filter((offer) => offer.offer_type === "membership").length,
    icon: Gift,
    iconClassName: "text-blue-400 bg-blue-400/10",
  },
  {
    label: "Subscriptions",
    getValue: (offers: ServerOffer[]) =>
      offers.filter((offer) => offer.offer_type === "subscription").length,
    icon: CreditCard,
    iconClassName: "text-purple-400 bg-purple-400/10",
  },
];

export default function OfferStats({ offers, loading }: OfferStatsProps) {
  return (
    <section
      aria-label="Offer statistics"
      aria-busy={loading}
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {STAT_ITEMS.map((stat) => {
        const Icon = stat.icon;

        return (
          <article
            key={stat.label}
            className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700 sm:p-5"
          >
            {loading ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-8 rounded-lg" />
                </div>
                <Skeleton className="h-7 w-12" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 text-xs font-medium text-zinc-400 sm:text-sm">
                    {stat.label}
                  </p>

                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${stat.iconClassName}`}
                  >
                    <Icon size={16} />
                  </span>
                </div>

                <p className="mt-4 text-2xl font-semibold tabular-nums tracking-tight text-zinc-100">
                  {stat.getValue(offers).toLocaleString("en-PH")}
                </p>
              </>
            )}
          </article>
        );
      })}
    </section>
  );
}
