import {
  formatMonthLabel,
  formatReportCurrency,
  type MonthlyReport,
} from "../utils/reportHelpers";

type MonthlyReportChartProps = {
  reports: MonthlyReport[];
  currencyCode: string;
};

export default function MonthlyReportChart({
  reports,
  currencyCode,
}: MonthlyReportChartProps) {
  const maxValue = Math.max(
    1,
    ...reports.flatMap((report) => [report.income, report.expenses]),
  );

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">
            Monthly comparison
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Income compared with expenses
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
            Income
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-red-400" />
            Expenses
          </span>
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="py-14 text-center">
          <p className="text-sm text-zinc-500">
            No financial records for this period.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {reports.map((report) => (
            <div key={report.month} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-zinc-300">
                  {formatMonthLabel(report.month)}
                </p>

                <p
                  className={`text-xs font-medium ${
                    report.profit >= 0 ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  Net: {formatReportCurrency(report.profit, currencyCode)}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="w-16 shrink-0 text-xs text-zinc-500">
                    Income
                  </span>
                  <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{
                        width: `${(report.income / maxValue) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="w-28 shrink-0 text-right text-xs tabular-nums text-zinc-400">
                    {formatReportCurrency(report.income, currencyCode)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="w-16 shrink-0 text-xs text-zinc-500">
                    Expenses
                  </span>
                  <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-red-400 transition-all"
                      style={{
                        width: `${(report.expenses / maxValue) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="w-28 shrink-0 text-right text-xs tabular-nums text-zinc-400">
                    {formatReportCurrency(report.expenses, currencyCode)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
