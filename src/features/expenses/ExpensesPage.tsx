import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import ExpenseDialog from "./components/ExpenseDialog";
import ExpenseFilters from "./components/ExpenseFilters";
import ExpenseStats from "./components/ExpenseStats";
import ExpenseTable from "./components/ExpenseTable";
import { useExpenses } from "./hooks/useExpenses";
import type { ExpenseRecord } from "./utils/expenseHelpers";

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

  return (
    <main className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Expenses
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Track your server's operating expenses
            {server?.name ? ` for ${server.name}` : ""}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading || saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/60 px-3 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={handleAddExpense}
              disabled={loading || saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Add expense
            </button>
          )}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-5">
          <h2 className="text-sm font-semibold text-red-400">
            Unable to load expenses
          </h2>
          <p className="mt-2 text-sm text-zinc-400">{error}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="mt-4 rounded-lg border border-red-400/20 px-3 py-2 text-sm font-medium text-red-400 transition hover:bg-red-400/10 disabled:opacity-50"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <ExpenseStats
            stats={stats}
            currencyCode={server?.currency_code ?? "PHP"}
          />

          <section className="space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Expense history
                </h2>
                <p className="text-sm text-zinc-500">
                  {filteredExpenses.length.toLocaleString("en-PH")}{" "}
                  {filteredExpenses.length === 1 ? "expense" : "expenses"}
                </p>
              </div>
            </div>

            <ExpenseFilters search={search} onSearchChange={setSearch} />

            {actionError && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-400"
              >
                <p>{actionError}</p>
                <button
                  type="button"
                  onClick={() => setActionError(null)}
                  aria-label="Dismiss error"
                  className="shrink-0 text-red-400/70 transition hover:text-red-400"
                >
                  ×
                </button>
              </div>
            )}

            {loading ? (
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 px-5 py-16 text-center">
                <RefreshCw
                  size={20}
                  className="mx-auto animate-spin text-zinc-500"
                />
                <p className="mt-3 text-sm text-zinc-500">
                  Loading expenses...
                </p>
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
          </section>
        </>
      )}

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
