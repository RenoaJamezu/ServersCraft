
import { ArrowDownRight, ArrowUpRight, Calculator, Wallet } from "lucide-react";

import {
  formatReportCurrency,
  type ReportSummary,
} from "../utils/reportHelpers";

type ReportStatsProps = {
  summary: ReportSummary;
  currencyCode: string;
};

const STAT_ITEMS = [
  {
    label: "Total income",
    getValue: (summary: ReportSummary) => summary.totalIncome,
    icon: ArrowUpRight,
    getValueClass: () => "text-emerald-400",
  },
  {
    label: "Total expenses",
    getValue: (summary: ReportSummary) => summary.totalExpenses,
    icon: ArrowDownRight,
    getValueClass: () => "text-red-400",
  },
  {
    label: "Net profit",
    getValue: (summary: ReportSummary) => summary.netProfit,
    icon: Calculator,
    getValueClass: (summary: ReportSummary) =>
      summary.netProfit >= 0 ? "text-emerald-400" : "text-red-400",
  },
];

export default function ReportStats({
  summary,
  currencyCode,
}: ReportStatsProps) {
  const incomeRecordCount =
    summary.approvedPaymentCount + summary.manualIncomeCount;

  return (
    <section
      aria-label="Financial statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {STAT_ITEMS.map((item) => {
        const Icon = item.icon;

        return (
          <article
            key={item.label}
            className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-zinc-700"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 text-sm font-medium text-zinc-400">
                {item.label}
              </p>

              <div
                aria-hidden="true"
                className="shrink-0 rounded-lg bg-zinc-800 p-2 text-zinc-400"
              >
                <Icon size={17} />
              </div>
            </div>

            <p
              className={`mt-4 break-words text-2xl font-bold tracking-tight tabular-nums ${item.getValueClass(summary)}`}
            >
              {formatReportCurrency(item.getValue(summary), currencyCode)}
            </p>
          </article>
        );
      })}

      <article className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-zinc-700">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm font-medium text-zinc-400">
            Income records
          </p>

          <div
            aria-hidden="true"
            className="shrink-0 rounded-lg bg-zinc-800 p-2 text-zinc-400"
          >
            <Wallet size={17} />
          </div>
        </div>

        <p className="mt-4 text-2xl font-bold tracking-tight tabular-nums text-zinc-100">
          {incomeRecordCount.toLocaleString("en-PH")}
        </p>

        <p className="mt-1 text-xs leading-5 text-zinc-500">
          {summary.approvedPaymentCount.toLocaleString("en-PH")} player payments
          {" · "}
          {summary.manualIncomeCount.toLocaleString("en-PH")} manual income
        </p>
      </article>
    </section>
  );
}
