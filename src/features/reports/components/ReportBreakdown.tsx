
import {
  ArrowDownRight,
  ArrowUpRight,
  Receipt,
  Users,
  Wallet,
} from "lucide-react";

import {
  formatReportCurrency,
  type ReportSummary,
} from "../utils/reportHelpers";

type ReportBreakdownProps = {
  summary: ReportSummary;
  currencyCode: string;
};

const INCOME_ITEMS = [
  {
    label: "Player payments",
    getCount: (summary: ReportSummary) => summary.approvedPaymentCount,
    getAmount: (summary: ReportSummary) => summary.playerPaymentIncome,
    icon: Users,
  },
  {
    label: "Manual income",
    getCount: (summary: ReportSummary) => summary.manualIncomeCount,
    getAmount: (summary: ReportSummary) => summary.manualIncome,
    icon: Wallet,
  },
];

export default function ReportBreakdown({
  summary,
  currencyCode,
}: ReportBreakdownProps) {
  return (
    <section
      aria-labelledby="financial-breakdown-title"
      className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"
    >
      <div>
        <h2
          id="financial-breakdown-title"
          className="text-base font-semibold text-zinc-100"
        >
          Financial breakdown
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Income sources and recorded expenses
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-3 flex items-center gap-2">
            <ArrowUpRight
              size={17}
              aria-hidden="true"
              className="shrink-0 text-emerald-400"
            />
            <h3 className="text-sm font-semibold text-zinc-200">
              Income sources
            </h3>
          </div>

          <div className="overflow-hidden rounded-lg border border-zinc-800">
            {INCOME_ITEMS.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 border-b border-zinc-800 p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="shrink-0 rounded-lg bg-zinc-800 p-2 text-zinc-400"
                    >
                      <Icon size={16} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-200">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {item.getCount(summary).toLocaleString("en-PH")} records
                      </p>
                    </div>
                  </div>

                  <p className="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums text-emerald-400">
                    {formatReportCurrency(
                      item.getAmount(summary),
                      currencyCode,
                    )}
                  </p>
                </div>
              );
            })}

            <div className="flex items-center justify-between gap-3 bg-zinc-900/70 p-4">
              <p className="min-w-0 text-sm font-semibold text-zinc-100">
                Total income
              </p>
              <p className="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums text-emerald-400">
                {formatReportCurrency(summary.totalIncome, currencyCode)}
              </p>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-3 flex items-center gap-2">
            <ArrowDownRight
              size={17}
              aria-hidden="true"
              className="shrink-0 text-red-400"
            />
            <h3 className="text-sm font-semibold text-zinc-200">Expenses</h3>
          </div>

          <div className="overflow-hidden rounded-lg border border-zinc-800">
            <div className="flex items-center justify-between gap-3 border-b border-zinc-800 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  aria-hidden="true"
                  className="shrink-0 rounded-lg bg-zinc-800 p-2 text-zinc-400"
                >
                  <Receipt size={16} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-200">
                    Recorded expenses
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {summary.expenseCount.toLocaleString("en-PH")} records
                  </p>
                </div>
              </div>

              <p className="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums text-red-400">
                {formatReportCurrency(summary.totalExpenses, currencyCode)}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 bg-zinc-900/70 p-4">
              <p className="min-w-0 text-sm font-semibold text-zinc-100">
                Total expenses
              </p>
              <p className="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums text-red-400">
                {formatReportCurrency(summary.totalExpenses, currencyCode)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
