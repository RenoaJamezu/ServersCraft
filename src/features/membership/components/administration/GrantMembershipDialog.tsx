import { useState } from "react";
import { CalendarClock } from "lucide-react";

import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import type {
  MembershipAdministrationPlayer,
  MembershipDurationType,
} from "../../hooks/useMembershipAdministration";

type GrantMembershipDialogProps = {
  player: MembershipAdministrationPlayer;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (
    durationType: MembershipDurationType,
    durationValue?: number,
  ) => Promise<void>;
};

export default function GrantMembershipDialog({
  player,
  busy,
  onCancel,
  onConfirm,
}: GrantMembershipDialogProps) {
  const [durationType, setDurationType] =
    useState<MembershipDurationType>("months");
  const [durationValue, setDurationValue] = useState("1");
  const [validationError, setValidationError] = useState("");

  async function handleConfirm() {
    if (busy) return;

    if (durationType === "lifetime") {
      await onConfirm("lifetime");
      return;
    }

    const value = Number(durationValue);

    if (!Number.isSafeInteger(value) || value <= 0) {
      setValidationError("Enter a whole number greater than zero.");
      return;
    }

    setValidationError("");
    await onConfirm(durationType, value);
  }

  return (
    <ConfirmDialog
      title="Grant membership"
      description={`Choose the membership duration for ${player.minecraft_username}. This is an owner-granted membership and will not create a payment or revenue record.`}
      confirmLabel="Grant membership"
      cancelLabel="Cancel"
      variant="primary"
      icon={CalendarClock}
      busy={busy}
      onCancel={onCancel}
      onConfirm={() => void handleConfirm()}
    >
      <div className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-zinc-300">
            Duration
          </span>

          <select
            value={durationType}
            onChange={(event) => {
              setDurationType(event.target.value as MembershipDurationType);
              setValidationError("");
            }}
            disabled={busy}
            className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-200 outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10 disabled:opacity-50"
          >
            <option value="days">Days</option>
            <option value="months">Months</option>
            <option value="lifetime">Lifetime</option>
          </select>
        </label>

        {durationType !== "lifetime" && (
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-zinc-300">
              {durationType === "days" ? "Number of days" : "Number of months"}
            </span>

            <input
              type="number"
              min="1"
              step="1"
              value={durationValue}
              onChange={(event) => {
                setDurationValue(event.target.value);
                setValidationError("");
              }}
              disabled={busy}
              aria-invalid={Boolean(validationError)}
              aria-describedby={
                validationError ? "membership-duration-error" : undefined
              }
              className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-200 outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10 disabled:opacity-50"
            />

            {validationError && (
              <p
                id="membership-duration-error"
                className="mt-1.5 text-xs text-red-400"
                role="alert"
              >
                {validationError}
              </p>
            )}
          </label>
        )}

        <p className="text-xs leading-5 text-zinc-500">
          {durationType === "lifetime"
            ? "Lifetime membership does not have an expiry date."
            : "If the player already has valid membership, the new duration extends from its current expiry date. Otherwise, it starts today."}
        </p>
      </div>
    </ConfirmDialog>
  );
}
