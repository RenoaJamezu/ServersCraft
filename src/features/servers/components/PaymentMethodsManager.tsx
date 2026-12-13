
import { useEffect, useState, type FormEvent } from "react";
import {
  CreditCard,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  Button,
  ConfirmDialog,
  IconButton,
  Input,
  Switch,
  Textarea,
} from "../../../components/ui";
import Skeleton from "../../../components/ui/Skeleton";
import {
  useServerPaymentMethods,
  type ServerPaymentMethod,
  type ServerPaymentMethodInput,
} from "../hooks/useServerPaymentMethods";

type PaymentMethodsManagerProps = {
  serverId: string;
  canManage: boolean;
};

const EMPTY_FORM: ServerPaymentMethodInput = {
  name: "",
  account_name: "",
  account_number: "",
  payment_link: "",
  instructions: "",
};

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
  canManage,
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
  } = useServerPaymentMethods(serverId, canManage);

  const [editingMethod, setEditingMethod] =
    useState<ServerPaymentMethod | null>(null);
  const [pendingDeleteMethod, setPendingDeleteMethod] =
    useState<ServerPaymentMethod | null>(null);
  const [form, setForm] = useState<ServerPaymentMethodInput>(EMPTY_FORM);
  const [formOpen, setFormOpen] = useState(false);
  const [togglingMethodId, setTogglingMethodId] = useState<string | null>(null);

  useEffect(() => {
    if (error) toast.error(getFriendlyError(error));
  }, [error]);

  useEffect(() => {
    if (success) toast.success(success);
  }, [success]);

  useEffect(() => {
    if (!formOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [formOpen]);

  useEffect(() => {
    if (!formOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) {
        setFormOpen(false);
        setEditingMethod(null);
        setForm(EMPTY_FORM);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [formOpen, saving]);

  function openAddForm() {
    if (!canManage) return;

    setEditingMethod(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }

  function openEditForm(method: ServerPaymentMethod) {
    if (!canManage) return;

    setEditingMethod(method);
    setForm({
      name: method.name,
      account_name: method.account_name ?? "",
      account_number: method.account_number ?? "",
      payment_link: method.payment_link ?? "",
      instructions: method.instructions ?? "",
    });
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;

    setFormOpen(false);
    setEditingMethod(null);
    setForm(EMPTY_FORM);
  }

  function updateField(field: keyof ServerPaymentMethodInput, value: string) {
    if (!canManage) return;

    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManage || saving) return;

    const name = form.name.trim();
    const accountNumber = form.account_number.trim();
    const paymentLink = form.payment_link.trim();

    if (!name) {
      toast.error("Enter a payment method name.");
      return;
    }

    if (!accountNumber && !paymentLink) {
      toast.error("Enter an account number or payment link.");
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
    }
  }

  async function handleToggle(method: ServerPaymentMethod) {
    if (!canManage || saving || togglingMethodId) return;

    setTogglingMethodId(method.id);

    try {
      await setMethodEnabled(method.id, !method.is_enabled);
    } finally {
      setTogglingMethodId(null);
    }
  }

  async function handleDelete() {
    if (!canManage || !pendingDeleteMethod || saving) return;

    const deleted = await deleteMethod(pendingDeleteMethod.id);

    if (deleted) {
      setPendingDeleteMethod(null);
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
      <div className="flex flex-col gap-4 border-b border-zinc-800 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CreditCard
              size={18}
              className="shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-zinc-100">
              Payment methods
            </h2>
          </div>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            View the payment accounts players can use when submitting payments
            for your server&apos;s available offers. Only enabled methods appear
            during payment submission.
          </p>
        </div>

        {canManage && (
          <Button
            type="button"
            onClick={openAddForm}
            disabled={loading || saving}
            leftIcon={<Plus size={16} />}
          >
            Add payment method
          </Button>
        )}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {!canManage && (
          <div className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-3.5">
            <ShieldCheck
              size={18}
              className="mt-0.5 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <p className="text-sm leading-6 text-zinc-400">
              These payment methods are available in read-only mode. You
              don&apos;t have permission to change their configuration.
            </p>
          </div>
        )}

        {loading ? (
          <div className="space-y-3" aria-label="Loading payment methods">
            {Array.from({ length: 2 }).map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4"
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

                  {canManage && (
                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      <Skeleton className="h-7 w-12 rounded-full" />
                      <Skeleton className="size-9 rounded-lg" />
                      <Skeleton className="size-9 rounded-lg" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : methods.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-950/20 px-5 py-10 text-center">
            <div className="mx-auto flex size-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-500">
              <CreditCard size={20} aria-hidden="true" />
            </div>

            <p className="mt-3 text-sm font-medium text-zinc-300">
              No payment methods added
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-zinc-500">
              {canManage
                ? "Add a payment account so players know where to send their payments."
                : "This server has not configured any payment methods yet."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {methods.map((method) => (
              <article
                key={method.id}
                className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4 transition-colors hover:border-zinc-700"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="min-w-0 break-words text-sm font-semibold text-zinc-100">
                        {method.name}
                      </h3>

                      <Badge
                        variant={method.is_enabled ? "success" : "neutral"}
                      >
                        {method.is_enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>

                    {method.account_name && (
                      <p className="break-words text-sm text-zinc-400">
                        Account name:{" "}
                        <span className="text-zinc-200">
                          {method.account_name}
                        </span>
                      </p>
                    )}

                    {method.account_number && (
                      <p className="break-all text-sm text-zinc-400">
                        Account number:{" "}
                        <span className="text-zinc-200">
                          {method.account_number}
                        </span>
                      </p>
                    )}

                    {method.payment_link && (
                      <p className="break-all text-sm text-zinc-400">
                        Payment link:{" "}
                        <span className="text-zinc-200">
                          {method.payment_link}
                        </span>
                      </p>
                    )}

                    {method.instructions && (
                      <p className="whitespace-pre-wrap break-words border-t border-zinc-800/70 pt-3 text-sm leading-6 text-zinc-500">
                        {method.instructions}
                      </p>
                    )}
                  </div>

                  {canManage && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-zinc-800/70 pt-3 sm:border-0 sm:pt-0">
                      <Switch
                        checked={method.is_enabled}
                        onChange={() => void handleToggle(method)}
                        label={`${method.is_enabled ? "Disable" : "Enable"} ${method.name}`}
                        disabled={saving || Boolean(togglingMethodId)}
                        loading={togglingMethodId === method.id}
                      />

                      <IconButton
                        type="button"
                        icon={<Pencil size={16} />}
                        label={`Edit ${method.name}`}
                        variant="outline"
                        size="sm"
                        onClick={() => openEditForm(method)}
                        disabled={saving}
                      />

                      <IconButton
                        type="button"
                        icon={<Trash2 size={16} />}
                        label={`Delete ${method.name}`}
                        variant="danger"
                        size="sm"
                        onClick={() => setPendingDeleteMethod(method)}
                        disabled={saving}
                      />
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {canManage && formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-method-dialog-title"
            aria-describedby="payment-method-dialog-description"
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
          >
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-800 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <h2
                  id="payment-method-dialog-title"
                  className="text-lg font-semibold text-zinc-100"
                >
                  {editingMethod
                    ? "Edit payment method"
                    : "Add payment method"}
                </h2>

                <p
                  id="payment-method-dialog-description"
                  className="mt-1 text-sm leading-6 text-zinc-400"
                >
                  Configure the payment account details players will see when
                  submitting payments.
                </p>
              </div>

              <IconButton
                type="button"
                icon={<X size={16} />}
                label="Close payment method dialog"
                onClick={closeForm}
                disabled={saving}
              />
            </header>

            <form
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
                <Input
                  id="payment-method-name"
                  label="Payment method name"
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder="e.g. GCash, Maya, BDO"
                  maxLength={50}
                  required
                  disabled={saving}
                  autoFocus
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    id="payment-account-name"
                    label="Account name"
                    value={form.account_name}
                    onChange={(event) =>
                      updateField("account_name", event.target.value)
                    }
                    placeholder="Name registered to the account"
                    maxLength={120}
                    disabled={saving}
                    helperText="Optional"
                  />

                  <Input
                    id="payment-account-number"
                    label="Account number"
                    value={form.account_number}
                    onChange={(event) =>
                      updateField("account_number", event.target.value)
                    }
                    placeholder="Mobile number or account number"
                    maxLength={255}
                    disabled={saving}
                    helperText="Optional"
                  />
                </div>

                <Input
                  id="payment-link"
                  label="Payment link"
                  type="url"
                  value={form.payment_link}
                  onChange={(event) =>
                    updateField("payment_link", event.target.value)
                  }
                  placeholder="https://..."
                  maxLength={2048}
                  disabled={saving}
                  helperText="Optional"
                />

                <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
                  <p className="text-xs leading-5 text-zinc-400">
                    Provide at least an account number or a payment link.
                  </p>
                </div>

                <Textarea
                  id="payment-instructions"
                  label="Payment instructions"
                  value={form.instructions}
                  onChange={(event) =>
                    updateField("instructions", event.target.value)
                  }
                  placeholder="Tell players what to do when sending payment..."
                  maxLength={1000}
                  rows={4}
                  disabled={saving}
                  helperText="Optional"
                />
              </div>

              <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-zinc-800 bg-zinc-950 px-4 py-4 sm:px-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </Button>

                <Button type="submit" loading={saving} disabled={saving}>
                  {editingMethod ? "Save changes" : "Add method"}
                </Button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {canManage && pendingDeleteMethod && (
        <ConfirmDialog
          title="Delete payment method?"
          description={`Delete the ${pendingDeleteMethod.name} payment method? Players will no longer see it.`}
          confirmLabel="Delete payment method"
          variant="danger"
          busy={saving}
          onCancel={() => setPendingDeleteMethod(null)}
          onConfirm={() => void handleDelete()}
        />
      )}
    </section>
  );
}
