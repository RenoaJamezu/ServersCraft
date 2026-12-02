import { CalendarDays, Receipt, TrendingDown } from "lucide-react";
import {
  formatExpenseCurrency,
  type ExpenseStats as ExpenseStatsType,
} from "../utils/expenseHelpers";

type ExpenseStatsProps = {
  stats: ExpenseStatsType;
  currencyCode: string;
};

export default function ExpenseStats({
  stats,
  currencyCode,
}: ExpenseStatsProps) {
  const cards = [
    {
      label: "Total expenses",
      value: formatExpenseCurrency(stats.totalExpenses, currencyCode),
      icon: TrendingDown,
      iconClass: "text-red-400",
      description: "All recorded expenses",
    },
    {
      label: "Expenses this month",
      value: formatExpenseCurrency(stats.monthlyExpenses, currencyCode),
      icon: CalendarDays,
      iconClass: "text-blue-400",
      description: "Recorded this month",
    },
    {
      label: "Expense records",
      value: stats.expenseCount.toLocaleString("en-PH"),
      icon: Receipt,
      iconClass: "text-zinc-300",
      description: "Total recorded entries",
    },
  ];

  return (
    <section
      aria-label="Expense statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <article
            key={card.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-zinc-400">{card.label}</p>

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/50">
                <Icon size={17} className={card.iconClass} />
              </div>
            </div>

            <p className="mt-4 break-words text-2xl font-semibold tabular-nums tracking-tight text-zinc-100">
              {card.value}
            </p>

            <p className="mt-2 text-xs leading-5 text-zinc-500">
              {card.description}
            </p>
          </article>
        );
      })}
    </section>
  );
}
