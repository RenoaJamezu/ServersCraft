import { useEffect, useRef, type FormEvent } from "react";
import { CircleAlert, LoaderCircle, X } from "lucide-react";
import type {
  PlayerFormValues,
  PlayerRecord,
  PlayerStatus,
} from "../utils/playerHelpers";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";

const inputClassName =
  "w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/60";

const focusableSelector = [
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

type PlayerDialogProps = {
  editingPlayer: PlayerRecord | null;
  form: PlayerFormValues;
  saving: boolean;
  formError: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onUpdateForm: <K extends keyof PlayerFormValues>(
    field: K,
    value: PlayerFormValues[K],
  ) => void;
};

export default function PlayerDialog({
  editingPlayer,
  form,
  saving,
  formError,
  onClose,
  onSubmit,
  onUpdateForm,
}: PlayerDialogProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(true);

  useEffect(() => {
    const previouslyFocused = document.activeElement;

    const firstInput = modalRef.current?.querySelector<HTMLElement>(
      "input:not([disabled]), textarea:not([disabled]), select:not([disabled])",
    );

    firstInput?.focus();

    return () => {
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    };
  }, []);

  useEffect(() => {
    function handleModalKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();

        if (saving) return;

        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = modalRef.current;
      if (!dialog) return;

      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter((element) => element.offsetParent !== null);

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (
        event.shiftKey &&
        (document.activeElement === firstElement ||
          document.activeElement === dialog)
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleModalKeyDown);

    return () => {
      document.removeEventListener("keydown", handleModalKeyDown);
    };
  }, [saving, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="player-modal-title"
        aria-describedby="player-modal-description"
        tabIndex={-1}
        className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl outline-none"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-5 py-4 sm:px-6">
          <div>
            <h2 id="player-modal-title" className="text-base font-semibold">
              {editingPlayer ? "Edit player" : "Add player"}
            </h2>

            <p
              id="player-modal-description"
              className="mt-1 text-xs text-zinc-500"
            >
              Player records don't require a ServersCraft account.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={onSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
            <div>
              <label
                htmlFor="minecraft_username"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Minecraft username <span className="text-red-400">*</span>
              </label>

              <input
                id="minecraft_username"
                maxLength={32}
                required
                value={form.minecraft_username}
                onChange={(event) =>
                  onUpdateForm("minecraft_username", event.target.value)
                }
                placeholder="Enter Minecraft username"
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="discord_username"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Discord username
              </label>

              <input
                id="discord_username"
                maxLength={100}
                value={form.discord_username}
                onChange={(event) =>
                  onUpdateForm("discord_username", event.target.value)
                }
                placeholder="Optional"
                className={inputClassName}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="player_status"
                  className="mb-2 block text-sm font-medium text-zinc-300"
                >
                  Status
                </label>

                <select
                  id="player_status"
                  value={form.status}
                  onChange={(event) =>
                    onUpdateForm("status", event.target.value as PlayerStatus)
                  }
                  className={inputClassName}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="banned">Banned</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="joined_at"
                  className="mb-2 block text-sm font-medium text-zinc-300"
                >
                  Join date
                </label>

                <input
                  id="joined_at"
                  type="date"
                  required
                  value={form.joined_at}
                  onChange={(event) =>
                    onUpdateForm("joined_at", event.target.value)
                  }
                  className={inputClassName}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="player_notes"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Notes
              </label>

              <textarea
                id="player_notes"
                rows={3}
                maxLength={2000}
                value={form.notes}
                onChange={(event) => onUpdateForm("notes", event.target.value)}
                placeholder="Optional notes about this player..."
                className={`${inputClassName} resize-y`}
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
              >
                <CircleAlert size={17} className="mt-0.5 shrink-0" />
                <p>{formError}</p>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-zinc-800 p-5 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <LoaderCircle size={16} className="animate-spin" />}

              {saving
                ? "Saving..."
                : editingPlayer
                  ? "Save changes"
                  : "Add player"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
