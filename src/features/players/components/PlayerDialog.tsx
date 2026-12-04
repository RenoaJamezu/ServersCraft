import { useEffect, useRef, type FormEvent } from "react";
import { CircleAlert, X } from "lucide-react";

import { Button, IconButton, Input, Textarea } from "../../../components/ui";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";
import type { PlayerFormValues, PlayerRecord } from "../utils/playerHelpers";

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

          <IconButton
            icon={<X size={18} />}
            label="Close dialog"
            variant="ghost"
            onClick={onClose}
            disabled={saving}
          />
        </div>

        <form
          onSubmit={onSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
            <Input
              id="minecraft_username"
              label="Minecraft username"
              required
              maxLength={32}
              value={form.minecraft_username}
              onChange={(event) =>
                onUpdateForm("minecraft_username", event.target.value)
              }
              placeholder="Enter Minecraft username"
            />

            <Input
              id="discord_username"
              label="Discord username"
              maxLength={100}
              value={form.discord_username}
              onChange={(event) =>
                onUpdateForm("discord_username", event.target.value)
              }
              placeholder="Optional"
            />

            <Input
              id="joined_at"
              type="date"
              label="Join date"
              required
              value={form.joined_at}
              onChange={(event) =>
                onUpdateForm("joined_at", event.target.value)
              }
            />

            <Textarea
              id="player_notes"
              label="Notes"
              rows={3}
              maxLength={2000}
              value={form.notes}
              onChange={(event) => onUpdateForm("notes", event.target.value)}
              placeholder="Optional notes about this player..."
              textareaSize="md"
            />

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
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button type="submit" loading={saving}>
              {saving
                ? "Saving..."
                : editingPlayer
                  ? "Save changes"
                  : "Add player"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
