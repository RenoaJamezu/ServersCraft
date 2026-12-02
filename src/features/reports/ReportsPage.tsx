import { RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import MonthlyReportChart from "./components/MonthlyReportChart";
import ReportBreakdown from "./components/ReportBreakdown";
import ReportPeriodFilter from "./components/ReportPeriodFilter";
import ReportStats from "./components/ReportStats";
import { useReports } from "./hooks/useReports";
import Skeleton from "../../components/ui/Skeleton";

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

  if (loading && !server) {
    return (
      <main className="mx-auto max-w-5xl space-y-8 px-5 py-8 sm:px-8 sm:py-10">
        {/* Breadcrumb and heading */}
        <div className="space-y-5">
          <nav className="flex items-center gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-2" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-2" />
            <Skeleton className="h-3 w-12" />
          </nav>

          <div className="flex flex-col gap-4 border-b border-zinc-800 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1">
              <Skeleton className="h-8 w-32 sm:h-9" />
              <Skeleton className="mt-3 h-4 w-72 max-w-full" />
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <Skeleton className="h-10 w-full rounded-lg sm:w-48" />
              <Skeleton className="h-10 w-full rounded-lg sm:w-28" />
            </div>
          </div>
        </div>

        {/* Financial overview */}
        <section className="space-y-4">
          <div>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-2 h-4 w-72 max-w-full" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/40 p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-9 w-9 rounded-lg" />
                </div>
                <Skeleton className="mt-4 h-8 w-36 max-w-full" />
                {index === 3 && (
                  <Skeleton className="mt-2 h-3 w-40 max-w-full" />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Monthly comparison chart */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Skeleton className="h-5 w-44" />
              <Skeleton className="mt-2 h-4 w-48" />
            </div>

            <div className="flex gap-4">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>

          <div className="mt-7 space-y-7">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-28" />
                </div>

                {["income", "expenses"].map((type) => (
                  <div
                    key={type}
                    className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 sm:grid-cols-[5rem_minmax(0,1fr)_8rem]"
                  >
                    <Skeleton className="h-3 w-14" />
                    <Skeleton className="h-3 w-full rounded-full" />
                    <Skeleton className="col-start-2 ml-auto h-3 w-24 sm:col-start-auto" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* Financial breakdown */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6">
          <div>
            <Skeleton className="h-5 w-44" />
            <Skeleton className="mt-2 h-4 w-64 max-w-full" />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {["income", "expenses"].map((section) => (
              <div key={section} className="min-w-0">
                <div className="mb-3 flex items-center gap-2">
                  <Skeleton className="h-4 w-4 rounded" />
                  <Skeleton className="h-4 w-28" />
                </div>

                <div className="overflow-hidden rounded-lg border border-zinc-800">
                  {Array.from({
                    length: section === "income" ? 3 : 2,
                  }).map((_, index) => (
                    <div
                      key={index}
                      className={`flex items-center justify-between gap-3 p-4 ${
                        index < (section === "income" ? 2 : 1)
                          ? "border-b border-zinc-800"
                          : "bg-zinc-900/70"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-28" />
                          <Skeleton className="h-3 w-20" />
                        </div>
                      </div>
                      <Skeleton className="h-4 w-28 max-w-[40%]" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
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
