import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import ManualIncomeDialog from "./components/ManualIncomeDialog";
import TransactionFilters from "./components/TransactionFilters";
import TransactionStats from "./components/TransactionStats";
import TransactionTable from "./components/TransactionTable";
import { useTransactions } from "./hooks/useTransactions";
import type { ManualIncomeRecord } from "./utils/transactionHelpers";
import Skeleton from "../../components/ui/Skeleton";

export default function TransactionsPage() {
  const {
    server,
    manualIncome,
    filteredTransactions,
    stats,
    loading,
    error,
    saving,
    isOwner,
    transactionFilter,
    setTransactionFilter,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    refresh,
    saveManualIncome,
    deleteManualIncome,
  } = useTransactions();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<ManualIncomeRecord | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);

  function handleAddIncome() {
    setSelectedEntry(null);
    setActionError(null);
    setDialogOpen(true);
  }

  function handleEditIncome(entryId: string) {
    const entry = manualIncome.find((item) => item.id === entryId);

    if (!entry) {
      setActionError("This income entry could not be found. Refresh the page.");
      return;
    }

    setSelectedEntry(entry);
    setActionError(null);
    setDialogOpen(true);
  }

  async function handleSaveIncome(
    input: {
      amount: number;
      date_received: string;
      description: string;
      notes: string | null;
    },
    entryId?: string,
  ) {
    await saveManualIncome(input, entryId);
    setDialogOpen(false);
    setSelectedEntry(null);
  }

  async function handleDeleteIncome(entryId: string) {
    const entry = manualIncome.find((item) => item.id === entryId);

    if (!entry) {
      setActionError("This income entry could not be found. Refresh the page.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${entry.description}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionError(null);

    try {
      await deleteManualIncome(entryId);
    } catch (deleteError) {
      setActionError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete this income entry.",
      );
    }
  }

  const currencyCode = server?.currency_code ?? "PHP";
  const timezone = server?.timezone ?? "Asia/Manila";

  if (loading && !server && !error) {
    return (
      <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-4 w-28" />
        </div>

        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="w-full">
            <Skeleton className="h-8 w-44 sm:h-9" />
            <Skeleton className="mt-3 h-4 w-64 max-w-full" />
          </div>

          <div className="flex shrink-0 gap-2">
            <Skeleton className="h-10 w-24 rounded-lg" />
            <Skeleton className="h-10 w-32 rounded-lg" />
          </div>
        </header>

        {/* Income overview */}
        <section className="mt-10 border-t border-zinc-800 pt-6">
          <div className="mb-5">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="mt-2 h-4 w-72 max-w-full" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-9 w-9 rounded-lg" />
                </div>
                <Skeleton className="mt-4 h-8 w-32 max-w-full" />
                <Skeleton className="mt-3 h-3 w-40 max-w-full" />
              </div>
            ))}
          </div>
        </section>

        {/* Transaction history */}
        <section className="mt-10 border-t border-zinc-800 pt-6">
          <div className="mb-5">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="mt-2 h-4 w-24" />
          </div>

          {/* Filters */}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className={`h-9 rounded-lg ${index === 0 ? "w-36" : "w-32"}`}
                />
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Skeleton className="h-11 min-w-0 flex-1 rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg sm:w-52" />
            </div>
          </div>

          {/* Table */}
          <div className="mt-5 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
            <div className="overflow-x-auto">
              <div className="min-w-[850px]">
                <div className="grid grid-cols-6 gap-4 border-b border-zinc-800 bg-zinc-900/70 px-5 py-4">
                  {[1, 2, 3, 4, 5, 6].map((item) => (
                    <Skeleton
                      key={item}
                      className={`h-3 w-20 ${
                        item === 5 || item === 6 ? "ml-auto" : ""
                      }`}
                    />
                  ))}
                </div>

                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-6 items-center gap-4 border-b border-zinc-800/70 px-5 py-5 last:border-b-0"
                  >
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="ml-auto h-4 w-24" />
                    <Skeleton className="ml-auto h-8 w-16 rounded-lg" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
        <Link to="/dashboard" className="transition hover:text-zinc-200">
          Dashboard
        </Link>
        <span>/</span>
        {server && (
          <>
            <Link
              to={`/servers/${server.id}`}
              className="max-w-[180px] truncate transition hover:text-zinc-200"
            >
              {server.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-zinc-300">Transactions</span>
      </div>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            Transactions
          </h1>
          <p className="mt-2 text-sm leading-7 text-zinc-400">
            Track player payments and other income
            {server?.name ? ` for ${server.name}` : ""}.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading || saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/60 px-3.5 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={handleAddIncome}
              disabled={loading || saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Add income
            </button>
          )}
        </div>
      </header>

      {error ? (
        <section className="mt-10 rounded-2xl border border-red-500/20 bg-red-500/5 p-6 sm:p-7">
          <h2 className="text-base font-semibold text-red-400">
            Unable to load transactions
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">{error}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-4 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Try again
          </button>
        </section>
      ) : (
        <>
          <section className="mt-10 border-t border-zinc-800 pt-6">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-zinc-100">
                Income overview
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Summary of player payments and manually recorded income
              </p>
            </div>

            <TransactionStats stats={stats} currencyCode={currencyCode} />
          </section>

          <section className="mt-10 border-t border-zinc-800 pt-6">
            <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-zinc-100">
                  Transaction history
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  {filteredTransactions.length.toLocaleString("en-PH")}{" "}
                  {filteredTransactions.length === 1
                    ? "transaction"
                    : "transactions"}
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <TransactionFilters
                transactionFilter={transactionFilter}
                onTransactionFilterChange={setTransactionFilter}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                search={search}
                onSearchChange={setSearch}
              />

              {actionError && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-3 rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400"
                >
                  <p>{actionError}</p>
                  <button
                    type="button"
                    onClick={() => setActionError(null)}
                    aria-label="Dismiss error"
                    className="shrink-0 text-red-400/70 transition hover:text-red-300"
                  >
                    ×
                  </button>
                </div>
              )}

              {loading ? (
                <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
                  <div className="overflow-x-auto">
                    <div className="min-w-[850px]">
                      <div className="grid grid-cols-6 gap-4 border-b border-zinc-800 bg-zinc-900/70 px-5 py-4">
                        {[1, 2, 3, 4, 5, 6].map((item) => (
                          <Skeleton
                            key={item}
                            className={`h-3 w-20 ${
                              item === 5 || item === 6 ? "ml-auto" : ""
                            }`}
                          />
                        ))}
                      </div>

                      {Array.from({ length: 5 }).map((_, index) => (
                        <div
                          key={index}
                          className="grid grid-cols-6 items-center gap-4 border-b border-zinc-800/70 px-5 py-5 last:border-b-0"
                        >
                          <div className="space-y-2">
                            <Skeleton className="h-4 w-36" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-4 w-28" />
                          <Skeleton className="h-6 w-20 rounded-full" />
                          <Skeleton className="ml-auto h-4 w-24" />
                          <Skeleton className="ml-auto h-8 w-16 rounded-lg" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <TransactionTable
                  transactions={filteredTransactions}
                  currencyCode={currencyCode}
                  timezone={timezone}
                  onEditManualIncome={handleEditIncome}
                  onDeleteManualIncome={(id) => void handleDeleteIncome(id)}
                />
              )}
            </div>
          </section>
        </>
      )}

      <ManualIncomeDialog
        open={dialogOpen}
        entry={selectedEntry}
        currencyCode={currencyCode}
        saving={saving}
        onClose={() => {
          if (saving) return;
          setDialogOpen(false);
          setSelectedEntry(null);
        }}
        onSave={handleSaveIncome}
      />
    </main>
  );
}
