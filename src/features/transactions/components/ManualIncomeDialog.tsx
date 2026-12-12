
import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";
import type { ManualIncomeRecord } from "../utils/transactionHelpers";

type ManualIncomeInput = {
  amount: number;
  date_received: string;
  description: string;
  notes: string | null;
};

type ManualIncomeDialogProps = {
  open: boolean;
  entry?: ManualIncomeRecord | null;
  currencyCode?: string;
  saving: boolean;
  onClose: () => void;
  onSave: (input: ManualIncomeInput, entryId?: string) => Promise<void>;
};

function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const inputClassName =
  "w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 hover:border-zinc-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10";

const labelClassName = "mb-2 block text-sm font-medium text-zinc-300";

export default function ManualIncomeDialog({
  open,
  entry = null,
  currencyCode = "PHP",
  saving,
  onClose,
  onSave,
}: ManualIncomeDialogProps) {
  const [amount, setAmount] = useState("");
  const [dateReceived, setDateReceived] = useState(getTodayDate());
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const isEditing = Boolean(entry);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;

    setAmount(entry ? String(entry.amount) : "");
    setDateReceived(entry?.date_received ?? getTodayDate());
    setDescription(entry?.description ?? "");
    setNotes(entry?.notes ?? "");
    setFormError(null);
  }, [open, entry]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setFormError(null);

    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError("Enter an amount greater than zero.");
      return;
    }

    if (
      !Number.isFinite(parsedAmount * 100) ||
      Math.round(parsedAmount * 100) !== parsedAmount * 100
    ) {
      setFormError("Amount can have up to two decimal places.");
      return;
    }

    if (!dateReceived) {
      setFormError("Select the date income was received.");
      return;
    }

    if (!description.trim()) {
      setFormError("Description is required.");
      return;
    }

    if (description.trim().length > 200) {
      setFormError("Description must be 200 characters or fewer.");
      return;
    }

    if (notes.trim().length > 2000) {
      setFormError("Notes must be 2,000 characters or fewer.");
      return;
    }

    try {
      await onSave(
        {
          amount: parsedAmount,
          date_received: dateReceived,
          description: description.trim(),
          notes: notes.trim() || null,
        },
        entry?.id,
      );
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to save income. Please try again.",
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-income-title"
        aria-describedby="manual-income-description"
        className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/40"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-800 px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <h2
              id="manual-income-title"
              className="text-lg font-semibold tracking-tight text-zinc-100"
            >
              {isEditing ? "Edit manual income" : "Add manual income"}
            </h2>

            <p
              id="manual-income-description"
              className="mt-1 text-sm leading-6 text-zinc-500"
            >
              Record income received outside player membership payments.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
            className="shrink-0 rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
            <div>
              <label htmlFor="income-amount" className={labelClassName}>
                Amount ({currencyCode})
              </label>

              <input
                id="income-amount"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                autoFocus
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                className={inputClassName}
              />
            </div>

            <div>
              <label htmlFor="income-date" className={labelClassName}>
                Date received
              </label>

              <input
                id="income-date"
                type="date"
                required
                value={dateReceived}
                onChange={(event) => setDateReceived(event.target.value)}
                className={inputClassName}
              />
            </div>

            <div>
              <label htmlFor="income-description" className={labelClassName}>
                Description <span className="text-red-400">*</span>
              </label>

              <input
                id="income-description"
                type="text"
                maxLength={200}
                required
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="e.g. Server sponsorship"
                className={inputClassName}
              />

              <p className="mt-1.5 text-right text-xs tabular-nums text-zinc-600">
                {description.length}/200
              </p>
            </div>

            <div>
              <label htmlFor="income-notes" className={labelClassName}>
                Notes{" "}
                <span className="font-normal text-zinc-500">(optional)</span>
              </label>

              <textarea
                id="income-notes"
                rows={3}
                maxLength={2000}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Additional details..."
                className={`${inputClassName} min-h-24 resize-y`}
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/20 bg-red-500/10 px-3.5 py-3 text-sm leading-6 text-red-400"
              >
                {formError}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-zinc-800 bg-zinc-900/20 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-zinc-700 bg-zinc-900/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : isEditing ? "Save changes" : "Add income"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
