import { useReports } from "./hooks/useReports";
import ReportBreakdown from "./components/ReportBreakdown";
import MonthlyReportChart from "./components/MonthlyReportChart";
import ReportPeriodFilter from "./components/ReportPeriodFilter";
import ReportStats from "./components/ReportStats";
import { RefreshCw } from "lucide-react";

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
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-emerald-400" />
      </div>
    );
  }

  if (error || !server) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6">
        <h2 className="font-semibold text-red-400">Unable to load reports</h2>
        <p className="mt-2 text-sm text-zinc-400">
          {error || "Server information is unavailable."}
        </p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Reports
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Financial overview for {server.name}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <ReportPeriodFilter period={period} onChange={setPeriod} />

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>

      <ReportStats summary={summary} currencyCode={server.currency_code} />

      <MonthlyReportChart
        reports={monthlyReports}
        currencyCode={server.currency_code}
      />

      <ReportBreakdown summary={summary} currencyCode={server.currency_code} />
    </div>
  );
}
