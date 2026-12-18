import { useEffect, useState } from "react";
import { AlertTriangle, ImagePlus, UserRound, X } from "lucide-react";

import Button from "../../../../components/ui/Button";
import type { MembershipAdministrationPlayer } from "../../hooks/useMembershipAdministration";

type IssuePlayerWarningDialogProps = {
  player: MembershipAdministrationPlayer;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (
    reason: string,
    description: string,
    evidenceFiles: File[],
  ) => void;
};

type EvidencePreview = {
  file: File;
  url: string;
};

const MIN_REASON_LENGTH = 2;
const MAX_REASON_LENGTH = 120;
const MIN_DESCRIPTION_LENGTH = 2;
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_EVIDENCE_FILES = 5;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function IssuePlayerWarningDialog({
  player,
  busy,
  onCancel,
  onConfirm,
}: IssuePlayerWarningDialogProps) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");

  const normalizedReason = reason.trim();
  const normalizedDescription = description.trim();

  const reasonValid =
    normalizedReason.length >= MIN_REASON_LENGTH &&
    normalizedReason.length <= MAX_REASON_LENGTH;

  const descriptionValid =
    normalizedDescription.length >= MIN_DESCRIPTION_LENGTH &&
    normalizedDescription.length <= MAX_DESCRIPTION_LENGTH;

  const canSubmit = reasonValid && descriptionValid && !busy;

  const previews: EvidencePreview[] = evidenceFiles.map((file) => ({
    file,
    url: URL.createObjectURL(file),
  }));

  // Revoke preview URLs when the file selection changes or the dialog unmounts.
  useEffect(() => {
    return () => {
      previews.forEach(({ url }) => URL.revokeObjectURL(url));
    };
    // Preview URLs are recreated whenever the selected files change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evidenceFiles]);

  function handleFileSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);

    // Allow selecting the same file again after removing it.
    event.target.value = "";

    if (selectedFiles.length === 0) return;

    setFileError("");

    const remainingSlots = MAX_EVIDENCE_FILES - evidenceFiles.length;

    if (remainingSlots <= 0) {
      setFileError(`You can attach up to ${MAX_EVIDENCE_FILES} images.`);
      return;
    }

    const acceptedFiles: File[] = [];
    const errors: string[] = [];

    for (const file of selectedFiles) {
      if (evidenceFiles.length + acceptedFiles.length >= MAX_EVIDENCE_FILES) {
        errors.push(`Only ${MAX_EVIDENCE_FILES} images can be attached.`);
        break;
      }

      if (!ALLOWED_TYPES.includes(file.type)) {
        errors.push(`${file.name}: use JPG, PNG, or WebP.`);
        continue;
      }

      if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
        errors.push(`${file.name}: image must be between 1 byte and 5 MB.`);
        continue;
      }

      const alreadySelected = evidenceFiles.some(
        (existing) =>
          existing.name === file.name &&
          existing.size === file.size &&
          existing.lastModified === file.lastModified,
      );

      const alreadyAccepted = acceptedFiles.some(
        (existing) =>
          existing.name === file.name &&
          existing.size === file.size &&
          existing.lastModified === file.lastModified,
      );

      if (alreadySelected || alreadyAccepted) {
        errors.push(`${file.name}: this image is already selected.`);
        continue;
      }

      acceptedFiles.push(file);
    }

    if (acceptedFiles.length > 0) {
      setEvidenceFiles((current) => [...current, ...acceptedFiles]);
    }

    if (errors.length > 0) {
      setFileError(errors.join(" "));
    }
  }

  function removeEvidence(index: number) {
    setEvidenceFiles((current) => current.filter((_, i) => i !== index));
    setFileError("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) return;

    onConfirm(normalizedReason, normalizedDescription, evidenceFiles);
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
              Warning reason<span className="ml-1 text-red-400">*</span>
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
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950/60 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-xs text-zinc-500">
                Keep the reason short and specific.
              </p>

              <span className="shrink-0 text-xs tabular-nums text-zinc-500">
                {reason.length}/{MAX_REASON_LENGTH}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="warning-description"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Description<span className="ml-1 text-red-400">*</span>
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
              className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-950/60 px-3 py-2.5 text-sm leading-6 text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-xs text-zinc-500">Include relevant details.</p>

              <span className="shrink-0 text-xs tabular-nums text-zinc-500">
                {description.length}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-sm font-medium text-zinc-300">
                Evidence images
                <span className="ml-1 font-normal text-zinc-500">
                  (optional)
                </span>
              </label>

              <span className="text-xs tabular-nums text-zinc-500">
                {evidenceFiles.length}/{MAX_EVIDENCE_FILES}
              </span>
            </div>

            <label
              className={`flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-zinc-700 bg-zinc-950/40 p-3 transition hover:border-emerald-400/50 hover:bg-zinc-800/40 ${
                busy || evidenceFiles.length >= MAX_EVIDENCE_FILES
                  ? "pointer-events-none opacity-50"
                  : ""
              }`}
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-400">
                <ImagePlus size={17} aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-200">
                  Attach evidence
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  JPG, PNG, or WebP · Up to 5 MB per image
                </p>
              </div>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={busy || evidenceFiles.length >= MAX_EVIDENCE_FILES}
                onChange={handleFileSelection}
                className="sr-only"
              />
            </label>

            {fileError && (
              <p role="alert" className="mt-2 text-xs leading-5 text-red-400">
                {fileError}
              </p>
            )}

            {previews.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {previews.map(({ file, url }, index) => (
                  <div
                    key={`${file.name}-${file.lastModified}-${index}`}
                    className="group relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950"
                  >
                    <img
                      src={url}
                      alt={`Evidence preview: ${file.name}`}
                      className="aspect-square w-full object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => removeEvidence(index)}
                      disabled={busy}
                      aria-label={`Remove ${file.name}`}
                      className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <X size={14} aria-hidden="true" />
                    </button>

                    <p className="truncate px-2 py-1.5 text-xs text-zinc-400">
                      {file.name}
                    </p>
                  </div>
                ))}
              </div>
            )}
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
