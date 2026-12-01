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

export default function TransactionStats({
  stats,
  currencyCode = "PHP",
}: TransactionStatsProps) {
  const cards = [
    {
      label: "Total income",
      value: formatCurrency(stats.totalIncome, currencyCode),
      description: "Approved payments and manual income",
      icon: ArrowDownToLine,
      iconClass: "bg-emerald-400/10 text-emerald-400",
    },
    {
      label: "Income this month",
      value: formatCurrency(stats.monthlyIncome, currencyCode),
      description: "Income received this month",
      icon: CalendarDays,
      iconClass: "bg-blue-400/10 text-blue-400",
    },
    {
      label: "Approved payments",
      value: stats.approvedPayments.toLocaleString("en-PH"),
      description: "Player payments approved",
      icon: CheckCircle2,
      iconClass: "bg-emerald-400/10 text-emerald-400",
    },
    {
      label: "Pending payments",
      value: stats.pendingPayments.toLocaleString("en-PH"),
      description: "Awaiting owner review",
      icon: Clock3,
      iconClass: "bg-amber-400/10 text-amber-400",
    },
  ];

  return (
    <section
      aria-label="Transaction statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-zinc-400">{card.label}</p>
                <p className="mt-2 break-words text-2xl font-semibold tracking-tight text-white">
                  {card.value}
                </p>
              </div>

              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.iconClass}`}
              >
                <Icon size={19} />
              </div>
            </div>

            <p className="mt-3 text-xs text-zinc-500">{card.description}</p>
          </div>
        );
      })}
    </section>
  );
}
