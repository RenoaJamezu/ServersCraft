
import {
  ArrowDownToLine,
  CalendarDays,
  CheckCircle2,
  Clock3,
} from "lucide-react";

import {
  formatCurrency,
  type TransactionStats as TransactionStatsType,
} from "../utils/transactionHelpers";

type TransactionStatsProps = {
  stats: TransactionStatsType;
  currencyCode?: string;
};

const STAT_ITEMS = [
  {
    label: "Total income",
    getValue: (stats: TransactionStatsType, currencyCode: string) =>
      formatCurrency(stats.totalIncome, currencyCode),
    description: "Approved payments and manual income",
    icon: ArrowDownToLine,
    iconClass: "text-emerald-400",
  },
  {
    label: "Income this month",
    getValue: (stats: TransactionStatsType, currencyCode: string) =>
      formatCurrency(stats.monthlyIncome, currencyCode),
    description: "Income received this month",
    icon: CalendarDays,
    iconClass: "text-blue-400",
  },
  {
    label: "Approved payments",
    getValue: (stats: TransactionStatsType) =>
      stats.approvedPayments.toLocaleString("en-PH"),
    description: "Player payments approved",
    icon: CheckCircle2,
    iconClass: "text-emerald-400",
  },
  {
    label: "Pending payments",
    getValue: (stats: TransactionStatsType) =>
      stats.pendingPayments.toLocaleString("en-PH"),
    description: "Awaiting owner review",
    icon: Clock3,
    iconClass: "text-amber-400",
  },
];

export default function TransactionStats({
  stats,
  currencyCode = "PHP",
}: TransactionStatsProps) {
  return (
    <section
      aria-label="Transaction statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {STAT_ITEMS.map((item) => {
        const Icon = item.icon;

        return (
          <article
            key={item.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 text-sm font-medium text-zinc-400">
                {item.label}
              </p>

              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/50"
              >
                <Icon size={17} className={item.iconClass} />
              </div>
            </div>

            <p className="mt-4 break-words text-2xl font-semibold tabular-nums tracking-tight text-zinc-100">
              {item.getValue(stats, currencyCode)}
            </p>

            <p className="mt-2 text-xs leading-5 text-zinc-500">
              {item.description}
            </p>
          </article>
        );
      })}
    </section>
  );
}
