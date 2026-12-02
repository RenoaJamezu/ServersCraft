import { useState } from "react";
import { Link } from "react-router-dom";
import { CircleAlert, Plus, RefreshCw } from "lucide-react";
import ExpenseDialog from "./components/ExpenseDialog";
import ExpenseFilters from "./components/ExpenseFilters";
import ExpenseStats from "./components/ExpenseStats";
import ExpenseTable from "./components/ExpenseTable";
import { useExpenses } from "./hooks/useExpenses";
import type { ExpenseRecord } from "./utils/expenseHelpers";
import Skeleton from "../../components/ui/Skeleton";

export default function ExpensesPage() {
  const {
    server,
    expenses,
    filteredExpenses,
    stats,
    loading,
    saving,
    error,
    search,
    setSearch,
    refresh,
    saveExpense,
    deleteExpense,
    isOwner,
  } = useExpenses();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);

  function handleAddExpense() {
    setSelectedExpense(null);
    setActionError(null);
    setDialogOpen(true);
  }

  function handleEditExpense(expenseId: string) {
    const expense = expenses.find((item) => item.id === expenseId);

    if (!expense) {
      setActionError("This expense could not be found. Refresh the page.");
      return;
    }

    setSelectedExpense(expense);
    setActionError(null);
    setDialogOpen(true);
  }

  async function handleSaveExpense(
    input: {
      amount: number;
      date_incurred: string;
      description: string;
      notes: string | null;
    },
    expenseId?: string,
  ) {
    await saveExpense(input, expenseId);
    setDialogOpen(false);
    setSelectedExpense(null);
  }

  async function handleDeleteExpense(expenseId: string) {
    const expense = expenses.find((item) => item.id === expenseId);

    if (!expense) {
      setActionError("This expense could not be found. Refresh the page.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${expense.description}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionError(null);

    try {
      await deleteExpense(expenseId);
    } catch (deleteError) {
      setActionError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete this expense.",
      );
    }
  }

  if (loading && !server) {
    return (
      <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        {/* Breadcrumb */}
        <div className="mb-5 flex items-center gap-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-4 w-16" />
        </div>

        {/* Heading and actions */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-8 w-36 sm:h-9 sm:w-44" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>

          <div className="flex shrink-0 gap-2">
            <Skeleton className="h-10 w-24 rounded-lg" />
            <Skeleton className="h-10 w-32 rounded-lg" />
          </div>
        </div>

        {/* Expense overview */}
        <section className="mt-10 border-t border-zinc-800 pt-6">
          <Skeleton className="mb-4 h-4 w-32" />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-9 w-9 rounded-lg" />
                </div>
                <Skeleton className="mt-4 h-7 w-36" />
                <Skeleton className="mt-3 h-3 w-32" />
              </div>
            ))}
          </div>
        </section>

        {/* Expense history */}
        <section className="mt-10 border-t border-zinc-800 pt-6">
          <div className="mb-5 space-y-2">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-4 w-24" />
          </div>

          <Skeleton className="h-11 w-full rounded-lg" />

          <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
            <div className="overflow-x-auto">
              <div className="min-w-[760px]">
                <div className="grid grid-cols-[2fr_1fr_1.5fr_1fr_0.7fr] gap-4 border-b border-zinc-800 bg-zinc-900/70 px-5 py-4">
                  {["w-24", "w-12", "w-16", "w-16", "w-16"].map(
                    (width, index) => (
                      <Skeleton key={index} className={`h-3 ${width}`} />
                    ),
                  )}
                </div>

                <div className="divide-y divide-zinc-800/70">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[2fr_1fr_1.5fr_1fr_0.7fr] items-center gap-4 px-5 py-5"
                    >
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="ml-auto h-4 w-20" />
                      <div className="flex justify-end gap-2">
                        <Skeleton className="h-8 w-8 rounded-lg" />
                        <Skeleton className="h-8 w-8 rounded-lg" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (error && !server) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center px-5">
        <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 text-center">
          <CircleAlert size={28} className="mx-auto text-red-400" />

          <h1 className="mt-4 text-lg font-semibold text-zinc-100">
            Unable to load expenses
          </h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">{error}</p>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center gap-2 text-sm text-zinc-500"
      >
        <Link to="/dashboard" className="transition hover:text-zinc-200">
          Dashboard
        </Link>

        <span aria-hidden="true">/</span>

        {server?.id ? (
          <Link
            to={`/servers/${server.id}`}
            className="max-w-[180px] truncate transition hover:text-zinc-200"
          >
            {server.name}
          </Link>
        ) : (
          <span className="max-w-[180px] truncate text-zinc-400">
            {server?.name ?? "Server"}
          </span>
        )}

        <span aria-hidden="true">/</span>
        <span className="text-zinc-300">Expenses</span>
      </nav>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            Expenses
          </h1>

          <p className="mt-2 text-sm leading-7 text-zinc-400">
            Track your server's operating expenses
            {server?.name ? ` for ${server.name}` : ""}.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading || saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/50 px-3.5 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={handleAddExpense}
              disabled={loading || saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Add expense
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-8 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4"
        >
          <CircleAlert size={18} className="mt-0.5 shrink-0 text-red-400" />

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-red-400">
              Unable to refresh expenses
            </h2>
            <p className="mt-1 text-sm leading-6 text-zinc-400">{error}</p>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="shrink-0 rounded-lg border border-red-400/20 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50 disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}

      <section className="mt-10 border-t border-zinc-800 pt-6">
        <h2 className="mb-4 text-sm font-semibold text-zinc-200">
          Expense overview
        </h2>

        <ExpenseStats
          stats={stats}
          currencyCode={server?.currency_code ?? "PHP"}
        />
      </section>

      <section className="mt-10 border-t border-zinc-800 pt-6">
        <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">
              Expense history
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {filteredExpenses.length.toLocaleString("en-PH")}{" "}
              {filteredExpenses.length === 1 ? "expense" : "expenses"}
            </p>
          </div>
        </div>

        <ExpenseFilters search={search} onSearchChange={setSearch} />

        {actionError && (
          <div
            role="alert"
            className="mt-4 flex items-start justify-between gap-3 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
          >
            <p>{actionError}</p>

            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Dismiss error"
              className="shrink-0 rounded p-1 text-red-400/70 transition hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50"
            >
              ×
            </button>
          </div>
        )}

        <div className="mt-4">
          {loading ? (
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
              <div className="overflow-x-auto">
                <div className="min-w-[760px]">
                  <div className="grid grid-cols-[2fr_1fr_1.5fr_1fr_0.7fr] gap-4 border-b border-zinc-800 bg-zinc-900/70 px-5 py-4">
                    {["w-24", "w-12", "w-16", "w-16", "w-16"].map(
                      (width, index) => (
                        <Skeleton key={index} className={`h-3 ${width}`} />
                      ),
                    )}
                  </div>

                  <div className="divide-y divide-zinc-800/70">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-[2fr_1fr_1.5fr_1fr_0.7fr] items-center gap-4 px-5 py-5"
                      >
                        <Skeleton className="h-4 w-36" />
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="ml-auto h-4 w-20" />
                        <div className="flex justify-end gap-2">
                          <Skeleton className="h-8 w-8 rounded-lg" />
                          <Skeleton className="h-8 w-8 rounded-lg" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <ExpenseTable
              expenses={filteredExpenses}
              currencyCode={server?.currency_code ?? "PHP"}
              timezone={server?.timezone ?? "Asia/Manila"}
              onEdit={handleEditExpense}
              onDelete={(id) => void handleDeleteExpense(id)}
              saving={saving}
            />
          )}
        </div>
      </section>

      <ExpenseDialog
        open={dialogOpen}
        expense={selectedExpense}
        currencyCode={server?.currency_code ?? "PHP"}
        saving={saving}
        onClose={() => {
          if (saving) return;
          setDialogOpen(false);
          setSelectedExpense(null);
        }}
        onSave={handleSaveExpense}
      />
    </main>
  );
}
