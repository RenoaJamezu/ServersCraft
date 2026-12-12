
import { type FormEvent } from "react";
import { Save } from "lucide-react";

import { Button, Input } from "../../../components/ui";

type MembershipFeeFormProps = {
  currentFee: number;
  monthlyFee: string;
  currencyCode: string;
  saving: boolean;
  error: string;
  success: string;
  hasChanges: boolean;
  onFeeChange: (value: string) => void;
  onSave: () => Promise<void>;
};

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export default function MembershipFeeForm({
  currentFee,
  monthlyFee,
  currencyCode,
  saving,
  error,
  success,
  hasChanges,
  onFeeChange,
  onSave,
}: MembershipFeeFormProps) {
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || !hasChanges) return;

    await onSave();
  }

  return (
    <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
      <div className="border-b border-zinc-800 px-4 py-4 sm:px-5">
        <h2 className="text-sm font-semibold text-zinc-100">
          Membership fee
        </h2>
        <p className="mt-1 text-sm leading-6 text-zinc-400">
          Set how much players pay for one month of membership.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Current monthly fee
            </p>

            <p className="mt-2 break-words text-2xl font-semibold tracking-tight tabular-nums text-zinc-100">
              {formatCurrency(currentFee, currencyCode)}
            </p>

            <p className="mt-1 text-xs text-zinc-500">
              Currency: {currencyCode}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              New monthly fee
            </p>

            <p className="mt-2 break-words text-2xl font-semibold tracking-tight tabular-nums text-emerald-400">
              {monthlyFee.trim() !== "" && Number.isFinite(Number(monthlyFee))
                ? formatCurrency(Number(monthlyFee), currencyCode)
                : "—"}
            </p>

            <p className="mt-1 text-xs text-zinc-500">
              {hasChanges ? "Unsaved changes" : "No pending changes"}
            </p>
          </div>
        </div>

        <div className="w-full max-w-md">
          <Input
            id="monthlyFee"
            label="New monthly fee"
            type="number"
            min="0"
            max="9999999999.99"
            step="0.01"
            inputMode="decimal"
            value={monthlyFee}
            onChange={(event) => onFeeChange(event.target.value)}
            disabled={saving}
            required
            placeholder="50.00"
            rightIcon={
              <span className="text-xs font-medium">{currencyCode}</span>
            }
            helperText="Enter 0 if your server offers free membership. Maximum two decimal places."
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/20 bg-red-500/5 px-3.5 py-3 text-sm leading-6 text-red-400"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-3 text-sm leading-6 text-emerald-400"
          >
            {success}
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-zinc-500">
            Existing payments keep their original fee records.
          </p>

          <Button
            type="submit"
            disabled={!hasChanges || saving}
            loading={saving}
            leftIcon={<Save size={16} aria-hidden="true" />}
          >
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </section>
  );
}
