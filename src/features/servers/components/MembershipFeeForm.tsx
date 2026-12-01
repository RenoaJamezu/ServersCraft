import { type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, LoaderCircle, Save } from "lucide-react";

type MembershipFeeFormProps = {
  currentFee: number;
  monthlyFee: string;
  currencyCode: string;
  serverUrl: string;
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
  serverUrl,
  saving,
  error,
  success,
  hasChanges,
  onFeeChange,
  onSave,
}: MembershipFeeFormProps) {
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave();
  }

  return (
    <section className="mt-8 max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-7">
      <div>
        <h2 className="text-base font-semibold text-zinc-100">
          Membership fee
        </h2>
        <p className="mt-1 text-sm leading-6 text-zinc-500">
          Set how much players pay for one month of membership.
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          Current monthly fee
        </p>
        <p className="mt-2 text-2xl font-semibold text-zinc-100">
          {formatCurrency(currentFee, currencyCode)}
        </p>
        <p className="mt-1 text-xs text-zinc-500">Currency: {currencyCode}</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6">
        <label
          htmlFor="monthlyFee"
          className="block text-sm font-medium text-zinc-200"
        >
          New monthly fee ({currencyCode})
        </label>

        <div className="mt-2">
          <input
            id="monthlyFee"
            type="number"
            min="0"
            max="9999999999.99"
            step="0.01"
            inputMode="decimal"
            value={monthlyFee}
            onChange={(event) => onFeeChange(event.target.value)}
            disabled={saving}
            required
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10 disabled:opacity-50"
            placeholder="50.00"
          />
        </div>

        <p className="mt-2 text-xs leading-5 text-zinc-500">
          Enter 0 if your server has free membership. Maximum two decimal
          places.
        </p>

        {monthlyFee.trim() !== "" && Number.isFinite(Number(monthlyFee)) && (
          <p className="mt-3 text-sm text-zinc-400">
            New fee:{" "}
            <span className="font-semibold text-zinc-200">
              {formatCurrency(Number(monthlyFee), currencyCode)}
            </span>{" "}
            per month
          </p>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving || !hasChanges}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {saving ? "Saving..." : "Save changes"}
          </button>

          <Link
            to={serverUrl}
            className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
          >
            Back to server
          </Link>
        </div>
      </form>
    </section>
  );
}
