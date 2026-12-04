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

  const parsedFee = Number(monthlyFee);
  const canPreviewFee =
    monthlyFee.trim() !== "" && Number.isFinite(parsedFee) && parsedFee >= 0;

  return (
    <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
      <div className="border-b border-zinc-800 px-5 py-4">
        <h2 className="text-sm font-semibold text-zinc-100">Membership fee</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Set how much players pay for one month of membership.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 p-5">
        {/* Current fee */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Current monthly fee
          </p>

          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">
            {formatCurrency(currentFee, currencyCode)}
          </p>

          <p className="mt-1 text-xs text-zinc-500">Currency: {currencyCode}</p>
        </div>

        {/* New fee */}
        <div className="max-w-md">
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

        {/* Fee preview */}
        {canPreviewFee && (
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 px-4 py-3">
            <p className="text-xs text-zinc-500">New monthly fee</p>
            <p className="mt-1 text-base font-semibold text-zinc-100">
              {formatCurrency(parsedFee, currencyCode)}
            </p>
          </div>
        )}

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/20 bg-red-500/5 px-3.5 py-3 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-3 text-sm text-emerald-400"
          >
            {success}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-5">
          <p className="text-xs text-zinc-500">
            Existing payments keep their original fee records.
          </p>

          <Button
            type="submit"
            disabled={!hasChanges}
            loading={saving}
            leftIcon={<Save size={16} />}
          >
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </section>
  );
}
