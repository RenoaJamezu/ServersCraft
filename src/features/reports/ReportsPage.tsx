import { RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import MonthlyReportChart from "./components/MonthlyReportChart";
import ReportBreakdown from "./components/ReportBreakdown";
import ReportPeriodFilter from "./components/ReportPeriodFilter";
import ReportStats from "./components/ReportStats";
import { useReports } from "./hooks/useReports";

export default function ReportsPage() {
  const {
    server,
    summary,
    monthlyReports,
    period,
    setPeriod,
    loading,
    error,
    refresh,
  } = useReports();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-emerald-400" />
          <p className="text-sm text-zinc-500">Loading reports...</p>
        </div>
      </div>
    );
  }

  if (error || !server) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-5 py-8 sm:px-8 sm:py-10">
        <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="font-semibold text-red-400">Unable to load reports</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "Server information is unavailable."}
          </p>

          <button
            type="button"
            onClick={() => void refresh()}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-5 py-8 sm:px-8 sm:py-10">
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link to="/dashboard" className="transition hover:text-zinc-300">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[180px] truncate">{server.name}</span>
          <span aria-hidden="true">/</span>
          <span className="text-zinc-300">Reports</span>
        </nav>

        <div className="flex flex-col gap-4 border-b border-zinc-800 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
              Reports
            </h1>
            <p className="mt-2 text-sm leading-7 text-zinc-400">
              Financial overview and performance for {server.name}.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <ReportPeriodFilter period={period} onChange={setPeriod} />

            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Financial overview
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Income, expenses, and net profit for the selected period.
          </p>
        </div>

        <ReportStats summary={summary} currencyCode={server.currency_code} />
      </section>

      <MonthlyReportChart
        reports={monthlyReports}
        currencyCode={server.currency_code}
      />

      <ReportBreakdown summary={summary} currencyCode={server.currency_code} />
    </div>
  );
}
