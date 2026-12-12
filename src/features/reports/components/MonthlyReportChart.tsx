
import {
  formatMonthLabel,
  formatReportCurrency,
  type MonthlyReport,
} from "../utils/reportHelpers";

type MonthlyReportChartProps = {
  reports: MonthlyReport[];
  currencyCode: string;
};

function getBarWidth(value: number, maxValue: number) {
  return `${Math.min(100, Math.max(0, (value / maxValue) * 100))}%`;
}

function getAccessibleValue(value: number, maxValue: number) {
  return Math.min(maxValue, Math.max(0, value));
}

export default function MonthlyReportChart({
  reports,
  currencyCode,
}: MonthlyReportChartProps) {
  const maxValue = Math.max(
    1,
    ...reports.flatMap((report) => [report.income, report.expenses]),
  );

  return (
    <section
      aria-labelledby="monthly-comparison-title"
      className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="monthly-comparison-title"
            className="text-base font-semibold text-zinc-100"
          >
            Monthly comparison
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Income compared with expenses
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-sm bg-emerald-400"
            />
            Income
          </span>

          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-sm bg-red-400"
            />
            Expenses
          </span>
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="flex min-h-40 items-center justify-center py-10 text-center">
          <div>
            <p className="text-sm font-medium text-zinc-300">
              No financial records
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              There are no records for the selected period.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-7 space-y-7">
          {reports.map((report) => {
            const monthLabel = formatMonthLabel(report.month);
            const incomeValue = getAccessibleValue(report.income, maxValue);
            const expenseValue = getAccessibleValue(report.expenses, maxValue);

            return (
              <div key={report.month} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-zinc-200">
                    {monthLabel}
                  </p>

                  <p
                    className={`text-xs font-medium tabular-nums ${report.profit >= 0 ? "text-emerald-400" : "text-red-400"
                      }`}
                  >
                    Net: {formatReportCurrency(report.profit, currencyCode)}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:grid-cols-[5rem_minmax(0,1fr)_8rem]">
                    <span className="text-xs text-zinc-500">Income</span>

                    <div
                      role="progressbar"
                      aria-label={`${monthLabel} income`}
                      aria-valuemin={0}
                      aria-valuemax={maxValue}
                      aria-valuenow={incomeValue}
                      aria-valuetext={formatReportCurrency(
                        report.income,
                        currencyCode,
                      )}
                      className="h-3 min-w-0 overflow-hidden rounded-full bg-zinc-800"
                    >
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                        style={{
                          width: getBarWidth(report.income, maxValue),
                        }}
                      />
                    </div>

                    <span className="col-start-2 text-right text-xs tabular-nums text-zinc-400 sm:col-start-auto">
                      {formatReportCurrency(report.income, currencyCode)}
                    </span>
                  </div>

                  <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:grid-cols-[5rem_minmax(0,1fr)_8rem]">
                    <span className="text-xs text-zinc-500">Expenses</span>

                    <div
                      role="progressbar"
                      aria-label={`${monthLabel} expenses`}
                      aria-valuemin={0}
                      aria-valuemax={maxValue}
                      aria-valuenow={expenseValue}
                      aria-valuetext={formatReportCurrency(
                        report.expenses,
                        currencyCode,
                      )}
                      className="h-3 min-w-0 overflow-hidden rounded-full bg-zinc-800"
                    >
                      <div
                        className="h-full rounded-full bg-red-400 transition-all duration-500"
                        style={{
                          width: getBarWidth(report.expenses, maxValue),
                        }}
                      />
                    </div>

                    <span className="col-start-2 text-right text-xs tabular-nums text-zinc-400 sm:col-start-auto">
                      {formatReportCurrency(report.expenses, currencyCode)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
