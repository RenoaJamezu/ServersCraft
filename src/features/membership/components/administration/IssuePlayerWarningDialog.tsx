
import { useState } from "react";
import { AlertTriangle, UserRound } from "lucide-react";

import Button from "../../../../components/ui/Button";
import type { MembershipAdministrationPlayer } from "../../hooks/useMembershipAdministration";

type IssuePlayerWarningDialogProps = {
  player: MembershipAdministrationPlayer;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (reason: string, description: string) => void;
};

const MIN_REASON_LENGTH = 2;
const MAX_REASON_LENGTH = 120;
const MIN_DESCRIPTION_LENGTH = 2;
const MAX_DESCRIPTION_LENGTH = 2000;

export default function IssuePlayerWarningDialog({
  player,
  busy,
  onCancel,
  onConfirm,
}: IssuePlayerWarningDialogProps) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");

  const normalizedReason = reason.trim();
  const normalizedDescription = description.trim();

  const reasonValid =
    normalizedReason.length >= MIN_REASON_LENGTH &&
    normalizedReason.length <= MAX_REASON_LENGTH;

  const descriptionValid =
    normalizedDescription.length >= MIN_DESCRIPTION_LENGTH &&
    normalizedDescription.length <= MAX_DESCRIPTION_LENGTH;

  const canSubmit = reasonValid && descriptionValid && !busy;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) return;

    onConfirm(normalizedReason, normalizedDescription);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="issue-warning-title"
        className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl"
      >
        <div className="flex items-start gap-3 border-b border-zinc-800 p-5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-amber-400">
            <AlertTriangle size={19} aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="issue-warning-title"
              className="text-base font-semibold text-zinc-100"
            >
              Issue player warning
            </h2>

            <p className="mt-1 text-sm text-zinc-400">
              Record a warning in this player's history.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="min-h-0 space-y-4 overflow-y-auto p-5"
        >
          <div className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-800/30 p-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-400">
              <UserRound size={16} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-zinc-200">
                {player.minecraft_username}
              </p>
              <p className="truncate text-xs text-zinc-500">
                {player.discord_username || "No Discord username"}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="warning-reason"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Warning reason
            </label>

            <input
              id="warning-reason"
              type="text"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={MAX_REASON_LENGTH}
              placeholder="e.g. Inappropriate behavior"
              disabled={busy}
              required
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950/60 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-xs text-zinc-500">
                Keep the reason short and specific.
              </p>

              <span
                className={`shrink-0 text-[10px] tabular-nums ${reason.length > MAX_REASON_LENGTH
                    ? "text-red-400"
                    : "text-zinc-500"
                  }`}
              >
                {reason.length}/{MAX_REASON_LENGTH}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="warning-description"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Description
            </label>

            <textarea
              id="warning-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={MAX_DESCRIPTION_LENGTH}
              rows={5}
              placeholder="Describe what happened and any relevant context..."
              disabled={busy}
              required
              className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-950/60 px-3 py-2.5 text-sm leading-6 text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-xs text-zinc-500">
                Include relevant details.
              </p>

              <span className="shrink-0 text-[10px] tabular-nums text-zinc-500">
                {description.length}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3">
            <p className="text-xs leading-5 text-amber-200/90">
              A warning is a record, not an automatic punishment. It will not
              ban the player, deactivate their account, revoke game access, or
              change their membership.
            </p>
            <p className="mt-2 text-xs leading-5 text-zinc-400">
              The player can acknowledge that they have seen the warning.
              Acknowledgment does not mean they agree with it.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-zinc-800 pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={busy}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={!canSubmit}
              loading={busy}
              leftIcon={<AlertTriangle size={14} />}
            >
              Issue warning
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
