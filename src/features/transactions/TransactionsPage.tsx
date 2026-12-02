import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import ManualIncomeDialog from "./components/ManualIncomeDialog";
import TransactionFilters from "./components/TransactionFilters";
import TransactionStats from "./components/TransactionStats";
import TransactionTable from "./components/TransactionTable";
import { useTransactions } from "./hooks/useTransactions";
import type { ManualIncomeRecord } from "./utils/transactionHelpers";
import Skeleton from "../../components/ui/Skeleton";
import PageError from "../../components/ui/PageError";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { showError, showSuccess } from "../../utils/toast";

export default function TransactionsPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const {
    server,
    manualIncome,
    filteredTransactions,
    stats,
    loading,
    error,
    saving,
    canManageIncome,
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
  const [deleteTarget, setDeleteTarget] = useState<ManualIncomeRecord | null>(
    null,
  );

  function handleAddIncome() {
    if (!canManageIncome) return;

    setSelectedEntry(null);
    setDialogOpen(true);
  }

  function handleEditIncome(entryId: string) {
    if (!canManageIncome) return;

    const entry = manualIncome.find((item) => item.id === entryId);

    if (!entry) {
      showError("Income entry not found", "Refresh the page and try again.");
      return;
    }

    setSelectedEntry(entry);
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
    if (!canManageIncome) {
      throw new Error("You do not have permission to manage manual income.");
    }

    await saveManualIncome(input, entryId);

    setDialogOpen(false);
    setSelectedEntry(null);

    showSuccess(
      entryId ? "Income entry updated" : "Income recorded",
      entryId
        ? "The income entry has been updated."
        : "The new income entry has been recorded.",
    );
  }

  function handleRequestDelete(entryId: string) {
    if (!canManageIncome) return;

    const entry = manualIncome.find((item) => item.id === entryId);

    if (!entry) {
      showError("Income entry not found", "Refresh the page and try again.");
      return;
    }

    setDeleteTarget(entry);
  }

  async function handleConfirmDelete() {
    if (!canManageIncome || !deleteTarget) return;

    try {
      await deleteManualIncome(deleteTarget.id);

      showSuccess(
        "Income entry deleted",
        `"${deleteTarget.description}" has been deleted.`,
      );

      setDeleteTarget(null);
    } catch (deleteError) {
      showError(
        "Unable to delete income entry",
        deleteError instanceof Error
          ? deleteError.message
          : "Something went wrong. Please try again.",
      );
    }
  }

  const currencyCode = server?.currency_code ?? "PHP";
  const timezone = server?.timezone ?? "Asia/Manila";

  if (loading && !server && !error) {
    return (
      <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="mb-8 flex items-center gap-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-4 w-28" />
        </div>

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

        <section className="mt-10 border-t border-zinc-800 pt-6">
          <div className="mb-5">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="mt-2 h-4 w-24" />
          </div>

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

  if (error) {
    return (
      <PageError
        title="Unable to load transactions"
        description={error}
        serverId={server?.id ?? serverId}
      />
    );
  }

  if (!server) {
    return (
      <PageError
        title="Unable to open transactions"
        description="This server is unavailable."
        serverId={serverId}
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
        <Link to="/dashboard" className="transition hover:text-zinc-200">
          Dashboard
        </Link>
        <span>/</span>
        <Link
          to={`/servers/${server.id}`}
          className="max-w-[180px] truncate transition hover:text-zinc-200"
        >
          {server.name}
        </Link>
        <span>/</span>
        <span className="text-zinc-300">Transactions</span>
      </div>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            Transactions
          </h1>
          <p className="mt-2 text-sm leading-7 text-zinc-400">
            Track player payments and other income for {server.name}.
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

          {canManageIncome && (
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
              onDeleteManualIncome={handleRequestDelete}
            />
          )}
        </div>
      </section>

      {canManageIncome && (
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
      )}

      {canManageIncome && deleteTarget && (
        <ConfirmDialog
          title="Delete income entry?"
          description={`Are you sure you want to delete "${deleteTarget.description}"? This action cannot be undone.`}
          confirmLabel="Delete income"
          busy={saving}
          variant="danger"
          onCancel={() => {
            if (saving) return;
            setDeleteTarget(null);
          }}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </main>
  );
}
