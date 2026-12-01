import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import ManualIncomeDialog from "./components/ManualIncomeDialog";
import TransactionFilters from "./components/TransactionFilters";
import TransactionStats from "./components/TransactionStats";
import TransactionTable from "./components/TransactionTable";
import { useTransactions } from "./hooks/useTransactions";
import type { ManualIncomeRecord } from "./utils/transactionHelpers";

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

  return (
    <main className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Track player payments and other income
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
              onClick={handleAddIncome}
              disabled={loading || saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Add income
            </button>
          )}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-5">
          <h2 className="text-sm font-semibold text-red-400">
            Unable to load transactions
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
          <TransactionStats
            stats={stats}
            currencyCode={server?.currency_code ?? "PHP"}
          />

          <section className="space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Transaction history
                </h2>
                <p className="text-sm text-zinc-500">
                  {filteredTransactions.length.toLocaleString("en-PH")}{" "}
                  {filteredTransactions.length === 1
                    ? "transaction"
                    : "transactions"}
                </p>
              </div>
            </div>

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
                  Loading transactions...
                </p>
              </div>
            ) : (
              <TransactionTable
                transactions={filteredTransactions}
                currencyCode={server?.currency_code ?? "PHP"}
                timezone={server?.timezone ?? "Asia/Manila"}
                onEditManualIncome={handleEditIncome}
                onDeleteManualIncome={(id) => void handleDeleteIncome(id)}
              />
            )}
          </section>
        </>
      )}

      <ManualIncomeDialog
        open={dialogOpen}
        entry={selectedEntry}
        currencyCode={server?.currency_code ?? "PHP"}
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
