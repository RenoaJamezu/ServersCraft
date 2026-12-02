import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  Save,
  Settings,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useServerSettings } from "./hooks/useServerSettings";
import MembershipFeeForm from "./components/MembershipFeeForm";
import PaymentMethodsManager from "./components/PaymentMethodsManager";
import Skeleton from "../../components/ui/Skeleton";

const inputClassName =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-50";

function Feedback({ error, success }: { error?: string; success?: string }) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3.5 py-3 text-sm text-red-400"
      >
        <AlertCircle size={16} className="mt-0.5 shrink-0" />
        <p>{error}</p>
      </div>
    );
  }

  if (success) {
    return (
      <div
        role="status"
        className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-3 text-sm text-emerald-400"
      >
        <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
        <p>{success}</p>
      </div>
    );
  }

  return null;
}

export default function ServerSettingsPage() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();

  const {
    server,
    serverName,
    serverDescription,
    monthlyFee,
    loading,
    saving,
    savingGeneralSettings,
    savingPaymentEnabled,
    error,
    success,
    generalSettingsError,
    generalSettingsSuccess,
    hasChanges,
    hasGeneralSettingsChanges,
    updateServerName,
    updateServerDescription,
    saveGeneralSettings,
    updateMonthlyFee,
    saveMonthlyFee,
    updatePaymentEnabled,
  } = useServerSettings(serverId);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-8 px-5 py-8 sm:px-8 sm:py-10">
        {/* Page heading */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-2" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-2" />
            <Skeleton className="h-3 w-16" />
          </div>

          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-8 w-52" />
              <Skeleton className="h-4 w-full max-w-md" />
            </div>
          </div>
        </div>

        {/* General settings */}
        <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="border-b border-zinc-800 px-5 py-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="mt-2 h-4 w-full max-w-sm" />
          </div>

          <div className="space-y-6 p-5">
            <div className="w-full max-w-md space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-3 w-56" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-3 w-full max-w-sm" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-5">
              <Skeleton className="h-3 w-52" />
              <Skeleton className="h-10 w-32 rounded-lg" />
            </div>
          </div>
        </section>

        {/* Player payments */}
        <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="border-b border-zinc-800 px-5 py-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-2 h-4 w-full max-w-sm" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="space-y-3">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-full max-w-lg" />
              <Skeleton className="h-4 w-full max-w-md" />
            </div>
            <Skeleton className="h-7 w-12 rounded-full" />
          </div>
        </section>

        {/* Membership fee */}
        <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="border-b border-zinc-800 px-5 py-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-2 h-4 w-full max-w-sm" />
          </div>

          <div className="space-y-5 p-5">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-10 w-full max-w-md rounded-lg" />
            </div>
            <div className="flex justify-end border-t border-zinc-800 pt-5">
              <Skeleton className="h-10 w-32 rounded-lg" />
            </div>
          </div>
        </section>

        {/* Payment methods */}
        <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 px-5 py-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-full max-w-sm" />
            </div>
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>

          <div className="space-y-3 p-5">
            {Array.from({ length: 2 }).map((_, index) => (
              <div
                key={index}
                className="rounded-lg border border-zinc-800 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <Skeleton className="h-7 w-12 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Important information */}
        <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="border-b border-zinc-800 px-5 py-4">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="mt-2 h-4 w-full max-w-sm" />
          </div>
          <div className="space-y-4 p-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex gap-3">
                <Skeleton className="mt-1 h-2 w-2 shrink-0 rounded-full" />
                <Skeleton className="h-4 w-full max-w-2xl" />
              </div>
            ))}
          </div>
        </section>

        {/* Back button */}
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>
    );
  }

  if (!server) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-5">
        <div className="w-full rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 text-center">
          <AlertCircle size={28} className="mx-auto text-red-400" />
          <h1 className="mt-4 text-lg font-semibold text-zinc-100">
            Unable to open settings
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "This server is unavailable."}
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (user?.id !== server.owner_user_id) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-5">
        <div className="w-full rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 text-center">
          <AlertCircle size={28} className="mx-auto text-amber-400" />
          <h1 className="mt-4 text-lg font-semibold text-zinc-100">
            Owner access required
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            Only this server&apos;s owner can change its settings.
          </p>
          <Link
            to={`/servers/${server.id}`}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to server
          </Link>
        </div>
      </div>
    );
  }

  const generalSettingsBusy =
    savingGeneralSettings || saving || savingPaymentEnabled;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-5 py-8 sm:px-8 sm:py-10">
      {/* Page heading */}
      <div>
        <div className="mb-3 flex items-center gap-2 text-xs text-zinc-500">
          <Link to="/dashboard" className="transition hover:text-zinc-200">
            Dashboard
          </Link>
          <span>/</span>
          <Link
            to={`/servers/${server.id}`}
            className="max-w-[180px] truncate transition hover:text-zinc-200"
          >
            {server.name}
          </Link>
          <span>/</span>
          <span className="text-zinc-300">Settings</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/10 bg-emerald-400/10 text-emerald-400">
            <Settings size={21} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Server settings
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Manage the details and configuration of {server.name}.
            </p>
          </div>
        </div>
      </div>

      {/* General settings */}
      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="border-b border-zinc-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            General settings
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Update your server&apos;s name and description.
          </p>
        </div>

        <div className="space-y-6 p-5">
          <div className="w-full max-w-md space-y-2">
            <label
              htmlFor="server-name"
              className="block text-sm font-medium text-zinc-300"
            >
              Server name
            </label>
            <input
              id="server-name"
              type="text"
              value={serverName}
              onChange={(event) => updateServerName(event.target.value)}
              maxLength={80}
              disabled={generalSettingsBusy}
              placeholder="Enter server name"
              className={inputClassName}
            />
            <p className="text-xs text-zinc-500">
              Must be between 2 and 80 characters.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="server-description"
                className="block text-sm font-medium text-zinc-300"
              >
                Description
              </label>
              <span className="text-xs tabular-nums text-zinc-500">
                {serverDescription.length}/2000
              </span>
            </div>
            <textarea
              id="server-description"
              value={serverDescription}
              onChange={(event) => updateServerDescription(event.target.value)}
              maxLength={2000}
              rows={5}
              disabled={generalSettingsBusy}
              placeholder="Describe your Minecraft server..."
              className={`${inputClassName} min-h-32 resize-y leading-6`}
            />
            <p className="text-xs text-zinc-500">
              Optional. This description can help players understand your
              server.
            </p>
          </div>

          <Feedback
            error={generalSettingsError}
            success={generalSettingsSuccess}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-5">
            <p className="text-xs text-zinc-500">
              Your server ID and URL will not change.
            </p>
            <button
              type="button"
              onClick={() => void saveGeneralSettings()}
              disabled={!hasGeneralSettingsChanges || generalSettingsBusy}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
            >
              {savingGeneralSettings ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {savingGeneralSettings ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </section>

      {/* Player payments */}
      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="border-b border-zinc-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            Player payments
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Control whether players can submit membership payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  server.payment_enabled ? "bg-emerald-400" : "bg-zinc-500"
                }`}
              />
              <span className="text-sm font-medium text-zinc-200">
                {server.payment_enabled
                  ? "Payments enabled"
                  : "Payments disabled"}
              </span>
            </div>
            <p className="mt-1.5 max-w-lg text-sm leading-6 text-zinc-400">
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
            disabled={generalSettingsBusy}
            onClick={() => void updatePaymentEnabled(!server.payment_enabled)}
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

      {/* Membership fee */}
      <MembershipFeeForm
        currentFee={server.monthly_fee}
        monthlyFee={monthlyFee}
        currencyCode={server.currency_code}
        saving={saving}
        error={error}
        success={success}
        hasChanges={hasChanges}
        onFeeChange={updateMonthlyFee}
        onSave={saveMonthlyFee}
      />

      {/* Payment methods */}
      <PaymentMethodsManager serverId={server.id} />

      {/* Important information */}
      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="border-b border-zinc-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            Important information
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Things to know before changing your server configuration.
          </p>
        </div>
        <div className="p-5">
          <ul className="space-y-3 text-sm leading-6 text-zinc-400">
            <li>
              New payment submissions use the currently configured monthly
              membership fee.
            </li>
            <li>
              Disabling payments does not change the monthly fee or existing
              payment records.
            </li>
            <li>
              Previously approved payments keep their original fee records.
            </li>
            <li>
              Setting the fee to zero makes the server free. Membership payment
              submissions will not be available.
            </li>
          </ul>
        </div>
      </section>

      <div>
        <Link
          to={`/servers/${server.id}`}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to server
        </Link>
      </div>
    </div>
  );
}
