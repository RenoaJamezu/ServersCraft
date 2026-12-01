import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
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

  useEffect(() => {
    if (!open) return;

    setAmount(entry ? String(entry.amount) : "");
    setDateReceived(entry?.date_received ?? getTodayDate());
    setDescription(entry?.description ?? "");
    setNotes(entry?.notes ?? "");
    setFormError(null);
  }, [open, entry]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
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
        className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-5">
          <div>
            <h2
              id="manual-income-title"
              className="text-lg font-semibold text-white"
            >
              {isEditing ? "Edit manual income" : "Add manual income"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Record income received outside player membership payments.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-900 hover:text-white disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)}>
          <div className="space-y-5 p-6">
            <div>
              <label
                htmlFor="income-amount"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Amount ({currencyCode})
              </label>
              <input
                id="income-amount"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
              />
            </div>

            <div>
              <label
                htmlFor="income-date"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Date received
              </label>
              <input
                id="income-date"
                type="date"
                required
                value={dateReceived}
                onChange={(event) => setDateReceived(event.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
              />
            </div>

            <div>
              <label
                htmlFor="income-description"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Description
                <span className="ml-1 text-red-400">*</span>
              </label>
              <input
                id="income-description"
                type="text"
                maxLength={200}
                required
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="e.g. Server sponsorship"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
              />
              <p className="mt-1 text-right text-xs text-zinc-600">
                {description.length}/200
              </p>
            </div>

            <div>
              <label
                htmlFor="income-notes"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Notes <span className="text-zinc-600">(optional)</span>
              </label>
              <textarea
                id="income-notes"
                rows={3}
                maxLength={2000}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Additional details..."
                className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2.5 text-sm text-red-400"
              >
                {formError}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-zinc-800 px-6 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : isEditing ? "Save changes" : "Add income"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
