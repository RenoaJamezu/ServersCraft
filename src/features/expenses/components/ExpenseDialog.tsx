
import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";
import type { ExpenseRecord } from "../utils/expenseHelpers";

type ExpenseDialogProps = {
  open: boolean;
  expense?: ExpenseRecord | null;
  currencyCode: string;
  saving: boolean;
  onClose: () => void;
  onSave: (
    input: {
      amount: number;
      date_incurred: string;
      description: string;
      notes: string | null;
    },
    expenseId?: string,
  ) => Promise<void>;
};

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const inputClassName =
  "w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-zinc-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-50";

export default function ExpenseDialog({
  open,
  expense,
  currencyCode,
  saving,
  onClose,
  onSave,
}: ExpenseDialogProps) {
  const [amount, setAmount] = useState("");
  const [dateIncurred, setDateIncurred] = useState(getTodayDate());
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;

    setAmount(expense ? String(expense.amount) : "");
    setDateIncurred(expense?.date_incurred ?? getTodayDate());
    setDescription(expense?.description ?? "");
    setNotes(expense?.notes ?? "");
    setValidationError(null);
  }, [open, expense]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocusedElement =
      document.activeElement as HTMLElement | null;

    const focusFrame = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();

        if (!saving) {
          onClose();
        }

        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;

      if (!dialog) return;

      const focusableElements = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (!firstElement || !lastElement) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);

      if (previouslyFocusedElement?.isConnected) {
        previouslyFocusedElement.focus();
      }
    };
  }, [open, saving, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    const trimmedAmount = amount.trim();
    const parsedAmount = Number(trimmedAmount);
    const trimmedDescription = description.trim();
    const trimmedNotes = notes.trim();

    if (
      !trimmedAmount ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0
    ) {
      setValidationError("Enter a valid amount greater than zero.");
      return;
    }

    if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(trimmedAmount)) {
      setValidationError("Amount can have a maximum of two decimal places.");
      return;
    }

    if (!dateIncurred) {
      setValidationError("Select the date of the expense.");
      return;
    }

    if (dateIncurred > getTodayDate()) {
      setValidationError("Expense date cannot be in the future.");
      return;
    }

    if (!trimmedDescription) {
      setValidationError("Description is required.");
      return;
    }

    if (trimmedDescription.length > 200) {
      setValidationError("Description cannot exceed 200 characters.");
      return;
    }

    if (trimmedNotes.length > 2000) {
      setValidationError("Notes cannot exceed 2,000 characters.");
      return;
    }

    await onSave(
      {
        amount: parsedAmount,
        date_incurred: dateIncurred,
        description: trimmedDescription,
        notes: trimmedNotes || null,
      },
      expense?.id,
    );
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-dialog-title"
        tabIndex={-1}
        className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl outline-none"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-5 py-5 sm:px-6">
          <div>
            <h2
              id="expense-dialog-title"
              className="text-lg font-semibold tracking-tight text-zinc-100"
            >
              {expense ? "Edit expense" : "Add expense"}
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Record an expense for your server.
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
            <div>
              <label
                htmlFor="expense-amount"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Amount ({currencyCode})
              </label>

              <input
                id="expense-amount"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                disabled={saving}
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="expense-date"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Date incurred
              </label>

              <input
                id="expense-date"
                type="date"
                required
                max={getTodayDate()}
                value={dateIncurred}
                onChange={(event) => setDateIncurred(event.target.value)}
                disabled={saving}
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="expense-description"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Description
              </label>

              <input
                id="expense-description"
                type="text"
                required
                maxLength={200}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="e.g. Server hosting"
                disabled={saving}
                className={inputClassName}
              />

              <p className="mt-1.5 text-right text-xs text-zinc-500">
                {description.length}/200
              </p>
            </div>

            <div>
              <label
                htmlFor="expense-notes"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Notes{" "}
                <span className="font-normal text-zinc-500">(optional)</span>
              </label>

              <textarea
                id="expense-notes"
                rows={3}
                maxLength={2000}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Additional details..."
                disabled={saving}
                className={`${inputClassName} resize-y`}
              />

              <p className="mt-1.5 text-right text-xs text-zinc-500">
                {notes.length}/2000
              </p>
            </div>

            {validationError && (
              <p
                role="alert"
                className="rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2.5 text-sm text-red-400"
              >
                {validationError}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-zinc-800 p-5 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : expense ? "Save changes" : "Add expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
