import { Link, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, LoaderCircle, Settings } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useServerSettings } from "./hooks/useServerSettings";
import MembershipFeeForm from "./components/MembershipFeeForm";

export default function ServerSettingsPage() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();

  const {
    server,
    monthlyFee,
    loading,
    saving,
    savingPaymentEnabled,
    error,
    success,
    hasChanges,
    updateMonthlyFee,
    saveMonthlyFee,
    updatePaymentEnabled,
  } = useServerSettings(serverId);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <LoaderCircle size={21} className="animate-spin text-emerald-400" />
          Loading server settings...
        </div>
      </div>
    );
  }

  if (!server) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-5">
        <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 text-center">
          <AlertCircle className="mx-auto text-red-400" size={28} />
          <h1 className="mt-4 text-lg font-semibold">
            Unable to open settings
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "This server is unavailable."}
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = user?.id === server.owner_user_id;

  if (!isOwner) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-5">
        <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 text-center">
          <AlertCircle className="mx-auto text-amber-400" size={28} />
          <h1 className="mt-4 text-lg font-semibold">Owner access required</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            Only this server&apos;s owner can change its settings.
          </p>
          <Link
            to={`/servers/${server.id}`}
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-emerald-400 hover:text-emerald-300"
          >
            <ArrowLeft size={16} />
            Back to server
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <Link to="/dashboard" className="transition hover:text-white">
          Dashboard
        </Link>
        <span>/</span>
        <Link
          to={`/servers/${server.id}`}
          className="transition hover:text-white"
        >
          {server.name}
        </Link>
        <span>/</span>
        <span className="text-zinc-300">Settings</span>
      </div>

      <div className="mt-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400">
            <Settings size={21} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Server settings
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Configure {server.name}.
            </p>
          </div>
        </div>
      </div>

      <section className="mt-8 max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900/30 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-zinc-100">
                Player payments
              </h2>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  server.payment_enabled
                    ? "bg-emerald-400/10 text-emerald-400"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {server.payment_enabled ? "Enabled" : "Disabled"}
              </span>
            </div>
            <p className="mt-1 text-sm leading-6 text-zinc-400">
              {server.payment_enabled
                ? "Players can submit membership payments using your configured monthly fee."
                : "Players cannot submit membership payments while this setting is disabled."}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={server.payment_enabled}
            aria-label="Enable player payments"
            disabled={saving || savingPaymentEnabled}
            onClick={() => {
              void updatePaymentEnabled(!server.payment_enabled);
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-50 ${
              server.payment_enabled ? "bg-emerald-400" : "bg-zinc-700"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                server.payment_enabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
            {savingPaymentEnabled && (
              <span className="absolute inset-0 flex items-center justify-center">
                <LoaderCircle
                  size={14}
                  className="animate-spin text-zinc-950"
                />
              </span>
            )}
          </button>
        </div>
      </section>

      <MembershipFeeForm
        currentFee={server.monthly_fee}
        monthlyFee={monthlyFee}
        currencyCode={server.currency_code}
        serverUrl={`/servers/${server.id}`}
        saving={saving}
        error={error}
        success={success}
        hasChanges={hasChanges}
        onFeeChange={updateMonthlyFee}
        onSave={saveMonthlyFee}
      />

      <div className="mt-6 max-w-2xl">
        <Link
          to={`/servers/${server.id}`}
          className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
        >
          Back to server
        </Link>
      </div>

      <section className="mt-6 max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900/20 p-5">
        <h2 className="text-sm font-semibold text-zinc-200">
          Important information
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-zinc-500">
          <li>• New payment submissions use the configured monthly fee.</li>
          <li>
            • Disabling payments does not change the monthly fee or existing
            payment records.
          </li>
          <li>
            • Previously approved payments keep their original fee records.
          </li>
          <li>
            • Setting the fee to zero makes the server free, and membership
            payment submissions will not be available.
          </li>
        </ul>
      </section>
    </div>
  );
}
