import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Plus, RefreshCw } from "lucide-react";
import ExpenseDialog from "./components/ExpenseDialog";
import ExpenseFilters from "./components/ExpenseFilters";
import ExpenseStats from "./components/ExpenseStats";
import ExpenseTable from "./components/ExpenseTable";
import { useExpenses } from "./hooks/useExpenses";
import type { ExpenseRecord } from "./utils/expenseHelpers";
import Skeleton from "../../components/ui/Skeleton";
import PageError from "../../components/ui/PageError";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { showError, showSuccess } from "../../utils/toast";

export default function ExpensesPage() {
  const { serverId } = useParams<{ serverId: string }>();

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
    canManageExpenses,
  } = useExpenses();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(
    null,
  );
  const [expenseToDelete, setExpenseToDelete] = useState<ExpenseRecord | null>(
    null,
  );

  function handleAddExpense() {
    setSelectedExpense(null);
    setDialogOpen(true);
  }

  function handleEditExpense(expenseId: string) {
    if (!canManageExpenses) return;

    const expense = expenses.find((item) => item.id === expenseId);

    if (!expense) {
      showError("Expense not found", "Refresh the page and try again.");
      return;
    }

    setSelectedExpense(expense);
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
    if (!canManageExpenses) {
      showError("Permission denied", "You cannot manage expenses.");
      return;
    }

    try {
      await saveExpense(input, expenseId);

      setDialogOpen(false);
      setSelectedExpense(null);

      showSuccess(
        expenseId ? "Expense updated" : "Expense added",
        expenseId
          ? "The expense has been updated successfully."
          : "The new expense has been recorded.",
      );
    } catch (saveError) {
      showError(
        "Unable to save expense",
        saveError instanceof Error ? saveError.message : "Please try again.",
      );
    }
  }

  function handleRequestDelete(expenseId: string) {
    if (!canManageExpenses) return;

    const expense = expenses.find((item) => item.id === expenseId);

    if (!expense) {
      showError("Expense not found", "Refresh the page and try again.");
      return;
    }

    setExpenseToDelete(expense);
  }

  async function handleConfirmDelete() {
    if (!expenseToDelete || !canManageExpenses) return;

    try {
      await deleteExpense(expenseToDelete.id);

      showSuccess(
        "Expense deleted",
        `"${expenseToDelete.description}" has been deleted.`,
      );

      setExpenseToDelete(null);
    } catch (deleteError) {
      showError(
        "Unable to delete expense",
        deleteError instanceof Error
          ? deleteError.message
          : "Please try again.",
      );
    }
  }

  if (loading && !server && !error) {
    return (
      <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="mb-5 flex items-center gap-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-4 w-16" />
        </div>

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
      <PageError
        title="Unable to load expenses"
        description={error}
        serverId={serverId}
      />
    );
  }

  if (!server) {
    return (
      <PageError
        title="Unable to open expenses"
        description="This server is unavailable."
        serverId={serverId}
      />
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

        <Link
          to={`/servers/${server.id}`}
          className="max-w-[180px] truncate transition hover:text-zinc-200"
        >
          {server.name}
        </Link>

        <span aria-hidden="true">/</span>
        <span className="text-zinc-300">Expenses</span>
      </nav>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            Expenses
          </h1>

          <p className="mt-2 text-sm leading-7 text-zinc-400">
            Track your server's operating expenses for {server.name}.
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

          {canManageExpenses && (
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
          className="mt-8 rounded-xl border border-red-500/20 bg-red-500/5 p-4"
        >
          <h2 className="text-sm font-semibold text-red-400">
            Unable to refresh expenses
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-400">{error}</p>
        </div>
      )}

      <section className="mt-10 border-t border-zinc-800 pt-6">
        <h2 className="mb-4 text-sm font-semibold text-zinc-200">
          Expense overview
        </h2>

        <ExpenseStats
          stats={stats}
          currencyCode={server.currency_code ?? "PHP"}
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
              currencyCode={server.currency_code ?? "PHP"}
              timezone={server.timezone ?? "Asia/Manila"}
              canManageExpenses={canManageExpenses}
              onEdit={handleEditExpense}
              onDelete={handleRequestDelete}
              saving={saving}
            />
          )}
        </div>
      </section>

      {canManageExpenses && (
        <ExpenseDialog
          open={dialogOpen}
          expense={selectedExpense}
          currencyCode={server.currency_code ?? "PHP"}
          saving={saving}
          onClose={() => {
            if (saving) return;
            setDialogOpen(false);
            setSelectedExpense(null);
          }}
          onSave={handleSaveExpense}
        />
      )}

      {expenseToDelete && (
        <ConfirmDialog
          title="Delete expense?"
          description={`Are you sure you want to delete "${expenseToDelete.description}"? This action cannot be undone.`}
          confirmLabel="Delete expense"
          cancelLabel="Keep expense"
          variant="danger"
          busy={saving}
          onCancel={() => {
            if (saving) return;
            setExpenseToDelete(null);
          }}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </main>
  );
}
