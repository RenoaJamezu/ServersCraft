import { CalendarDays, Receipt, TrendingDown } from "lucide-react";

import {
  formatExpenseCurrency,
  type ExpenseStats as ExpenseStatsType,
} from "../utils/expenseHelpers";

type ExpenseStatsProps = {
  stats: ExpenseStatsType;
  currencyCode: string;
};

const STAT_ITEMS = [
  {
    label: "Total expenses",
    getValue: (stats: ExpenseStatsType, currencyCode: string) =>
      formatExpenseCurrency(stats.totalExpenses, currencyCode),
    icon: TrendingDown,
    iconClass: "text-red-400",
    description: "All recorded expenses",
  },
  {
    label: "Expenses this month",
    getValue: (stats: ExpenseStatsType, currencyCode: string) =>
      formatExpenseCurrency(stats.monthlyExpenses, currencyCode),
    icon: CalendarDays,
    iconClass: "text-blue-400",
    description: "Recorded this month",
  },
  {
    label: "Expense records",
    getValue: (stats: ExpenseStatsType) =>
      stats.expenseCount.toLocaleString("en-PH"),
    icon: Receipt,
    iconClass: "text-zinc-300",
    description: "Total recorded entries",
  },
];

export default function ExpenseStats({
  stats,
  currencyCode,
}: ExpenseStatsProps) {
  return (
    <section
      aria-label="Expense statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {STAT_ITEMS.map((item) => {
        const Icon = item.icon;

        return (
          <article
            key={item.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-zinc-400">{item.label}</p>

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
