import { useState, type FormEvent } from "react";
import {
  CreditCard,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  useServerPaymentMethods,
  type ServerPaymentMethod,
  type ServerPaymentMethodInput,
} from "../hooks/useServerPaymentMethods";
import Skeleton from "../../../components/ui/Skeleton";

type PaymentMethodsManagerProps = {
  serverId: string;
};

const EMPTY_FORM: ServerPaymentMethodInput = {
  name: "",
  account_name: "",
  account_number: "",
  payment_link: "",
  instructions: "",
};

const inputClassName =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10";

const labelClassName = "mb-1.5 block text-sm font-medium text-zinc-300";

function getFriendlyError(message: string) {
  if (
    message.toLowerCase().includes("server_payment_methods_server_name_uidx") ||
    message.toLowerCase().includes("duplicate key")
  ) {
    return "A payment method with that name already exists.";
  }

  return message;
}

export default function PaymentMethodsManager({
  serverId,
}: PaymentMethodsManagerProps) {
  const {
    methods,
    loading,
    saving,
    error,
    success,
    addMethod,
    updateMethod,
    setMethodEnabled,
    deleteMethod,
  } = useServerPaymentMethods(serverId);

  const [editingMethod, setEditingMethod] =
    useState<ServerPaymentMethod | null>(null);
  const [form, setForm] = useState<ServerPaymentMethodInput>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  function openAddForm() {
    setEditingMethod(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(method: ServerPaymentMethod) {
    setEditingMethod(method);
    setForm({
      name: method.name,
      account_name: method.account_name ?? "",
      account_number: method.account_number ?? "",
      payment_link: method.payment_link ?? "",
      instructions: method.instructions ?? "",
    });
    setFormError("");
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;

    setFormOpen(false);
    setEditingMethod(null);
    setForm(EMPTY_FORM);
    setFormError("");
  }

  function updateField(field: keyof ServerPaymentMethodInput, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const name = form.name.trim();
    const accountNumber = form.account_number.trim();
    const paymentLink = form.payment_link.trim();

    if (!name) {
      setFormError("Enter a payment method name.");
      return;
    }

    if (!accountNumber && !paymentLink) {
      setFormError("Enter an account number or payment link.");
      return;
    }

    const input = {
      ...form,
      name,
      account_name: form.account_name.trim(),
      account_number: accountNumber,
      payment_link: paymentLink,
      instructions: form.instructions.trim(),
    };

    const saved = editingMethod
      ? await updateMethod(editingMethod.id, input)
      : await addMethod(input);

    if (saved) {
      setFormOpen(false);
      setEditingMethod(null);
      setForm(EMPTY_FORM);
    } else {
      // The hook stores the database error. Show it beside the form too.
      setFormError(
        error
          ? getFriendlyError(error)
          : "Could not save this payment method. Please try again.",
      );
    }
  }

  async function handleDelete(method: ServerPaymentMethod) {
    const confirmed = window.confirm(
      `Delete the ${method.name} payment method? Members will no longer see it.`,
    );

    if (!confirmed) return;

    await deleteMethod(method.id);
  }

  return (
    <section className="border-t border-zinc-800 pt-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-semibold text-zinc-100">
              Payment methods
            </h2>
          </div>

          <p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-400">
            Add the payment accounts your members can use. Only enabled methods
            will appear on the membership payment page.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          disabled={loading || saving}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add payment method
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {getFriendlyError(error)}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
        >
          {success}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-medium text-zinc-100">
              {editingMethod ? "Edit payment method" : "New payment method"}
            </h3>

            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              aria-label="Close payment method form"
              className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div>
            <label htmlFor="payment-method-name" className={labelClassName}>
              Payment method name
            </label>
            <input
              id="payment-method-name"
              className={inputClassName}
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="e.g. GCash, Maya, BDO"
              maxLength={50}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="payment-account-name" className={labelClassName}>
                Account name
                <span className="ml-1 font-normal text-zinc-500">
                  (optional)
                </span>
              </label>
              <input
                id="payment-account-name"
                className={inputClassName}
                value={form.account_name}
                onChange={(event) =>
                  updateField("account_name", event.target.value)
                }
                placeholder="Name registered to the account"
                maxLength={120}
              />
            </div>

            <div>
              <label
                htmlFor="payment-account-number"
                className={labelClassName}
              >
                Account number
                <span className="ml-1 font-normal text-zinc-500">
                  (optional)
                </span>
              </label>
              <input
                id="payment-account-number"
                className={inputClassName}
                value={form.account_number}
                onChange={(event) =>
                  updateField("account_number", event.target.value)
                }
                placeholder="Mobile number or account number"
                maxLength={255}
              />
            </div>
          </div>

          <div>
            <label htmlFor="payment-link" className={labelClassName}>
              Payment link
              <span className="ml-1 font-normal text-zinc-500">(optional)</span>
            </label>
            <input
              id="payment-link"
              type="url"
              className={inputClassName}
              value={form.payment_link}
              onChange={(event) =>
                updateField("payment_link", event.target.value)
              }
              placeholder="https://..."
              maxLength={2048}
            />
          </div>

          <p className="text-xs leading-5 text-zinc-500">
            Provide at least an account number or a payment link.
          </p>

          <div>
            <label htmlFor="payment-instructions" className={labelClassName}>
              Payment instructions
              <span className="ml-1 font-normal text-zinc-500">(optional)</span>
            </label>
            <textarea
              id="payment-instructions"
              className={`${inputClassName} min-h-24 resize-y`}
              value={form.instructions}
              onChange={(event) =>
                updateField("instructions", event.target.value)
              }
              placeholder="Tell members what to do when sending payment..."
              maxLength={1000}
              rows={4}
            />
          </div>

          {formError && (
            <p role="alert" className="text-sm text-red-400">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {editingMethod ? "Save changes" : "Add method"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-5 w-32" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>

                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-4 w-56" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>

                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-20 rounded-lg" />
                    <Skeleton className="h-8 w-9 rounded-lg" />
                    <Skeleton className="h-8 w-9 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : methods.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-700 px-4 py-8 text-center">
            <CreditCard className="mx-auto h-6 w-6 text-zinc-500" />
            <p className="mt-3 text-sm font-medium text-zinc-300">
              No payment methods added
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Add a payment account so members know where to send their fees.
            </p>
          </div>
        ) : (
          methods.map((method) => (
            <div
              key={method.id}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium text-zinc-100">{method.name}</h3>

                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        method.is_enabled
                          ? "bg-emerald-400/10 text-emerald-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {method.is_enabled ? "Enabled" : "Disabled"}
                    </span>
                  </div>

                  {method.account_name && (
                    <p className="mt-2 text-sm text-zinc-400">
                      Account name:{" "}
                      <span className="text-zinc-200">
                        {method.account_name}
                      </span>
                    </p>
                  )}

                  {method.account_number && (
                    <p className="mt-1 break-all text-sm text-zinc-400">
                      Account number:{" "}
                      <span className="text-zinc-200">
                        {method.account_number}
                      </span>
                    </p>
                  )}

                  {method.payment_link && (
                    <p className="mt-1 break-all text-sm text-zinc-400">
                      Payment link:{" "}
                      <span className="text-zinc-200">
                        {method.payment_link}
                      </span>
                    </p>
                  )}

                  {method.instructions && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-500">
                      {method.instructions}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void setMethodEnabled(method.id, !method.is_enabled)
                    }
                    disabled={saving}
                    className="rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {method.is_enabled ? "Disable" : "Enable"}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditForm(method)}
                    disabled={saving}
                    aria-label={`Edit ${method.name}`}
                    className="rounded-lg border border-zinc-700 p-2 text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDelete(method)}
                    disabled={saving}
                    aria-label={`Delete ${method.name}`}
                    className="rounded-lg border border-red-500/20 p-2 text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
