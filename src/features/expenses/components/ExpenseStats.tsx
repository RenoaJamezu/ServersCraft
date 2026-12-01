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
      description: "All recorded expenses",
    },
    {
      label: "Expenses this month",
      value: formatExpenseCurrency(stats.monthlyExpenses, currencyCode),
      icon: CalendarDays,
      description: "Recorded this month",
    },
    {
      label: "Expense records",
      value: stats.expenseCount.toLocaleString("en-PH"),
      icon: Receipt,
      description: "Total recorded entries",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-400">
                  {card.label}
                </p>

                <p className="mt-3 break-words text-2xl font-bold tracking-tight text-white">
                  {card.value}
                </p>

                <p className="mt-2 text-xs text-zinc-500">{card.description}</p>
              </div>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-400/20 bg-red-400/10 text-red-400">
                <Icon size={19} />
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
