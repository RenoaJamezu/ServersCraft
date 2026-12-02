import { useState, type FormEvent } from "react";
import { Check, CircleAlert, Globe, LoaderCircle, X } from "lucide-react";
import type { CreateServerInput } from "../hooks/useServers";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";

type CreateServerModalProps = {
  onClose: () => void;
  onCreate: (input: CreateServerInput) => Promise<string | null>;
  onCreated: () => void;
};

const inputClassName =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15";

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export default function CreateServerModal({
  onClose,
  onCreate,
  onCreated,
}: CreateServerModalProps) {
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [description, setDescription] = useState("");
  const [paymentEnabled, setPaymentEnabled] = useState(false);
  const [currency, setCurrency] = useState("PHP");
  const [timezone, setTimezone] = useState("Asia/Manila");

  useBodyScrollLock(true);

  function handleNameChange(value: string) {
    setName(value);

    if (!slugManuallyEdited) {
      setSlug(createSlug(value));
    }
  }

  function handleSlugChange(value: string) {
    setSlugManuallyEdited(true);
    setSlug(createSlug(value));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError("");
    setCreating(true);

    try {
      const error = await onCreate({
        name,
        slug,
        description,
        paymentEnabled,
        currency,
        timezone,
      });

      if (error) {
        setCreateError(error);
      } else {
        onCreated();
      }
    } finally {
      setCreating(false);
    }
  }

  function handleClose() {
    if (creating) return;
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-server-title"
        className="my-auto w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl shadow-black/40"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-5">
          <div>
            <h2
              id="create-server-title"
              className="text-lg font-semibold text-white"
            >
              Create a server
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Set up your Minecraft community workspace.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={creating}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-white disabled:opacity-40"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label
              htmlFor="server-name"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Server name
            </label>
            <input
              id="server-name"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              placeholder="e.g. My Minecraft Community"
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="server-slug"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Server URL slug
            </label>
            <div className="flex overflow-hidden rounded-lg border border-zinc-700 bg-zinc-950 focus-within:border-emerald-500">
              <span className="flex items-center border-r border-zinc-800 px-3 text-sm text-zinc-500">
                /
              </span>
              <input
                id="server-slug"
                required
                minLength={3}
                maxLength={60}
                value={slug}
                onChange={(event) => handleSlugChange(event.target.value)}
                placeholder="my-minecraft-community"
                className="w-full bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-600"
              />
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              Lowercase letters, numbers, and hyphens only.
            </p>
          </div>

          <div>
            <label
              htmlFor="server-description"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Description <span className="text-zinc-600">(optional)</span>
            </label>
            <textarea
              id="server-description"
              maxLength={2000}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Tell players about your community..."
              className={`${inputClassName} resize-y`}
            />
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={paymentEnabled}
                onChange={(event) => setPaymentEnabled(event.target.checked)}
                className="mt-1 h-4 w-4 accent-emerald-400"
              />
              <span>
                <span className="block text-sm font-medium text-zinc-200">
                  Enable payments
                </span>
                <span className="mt-1 block text-xs leading-5 text-zinc-500">
                  Allow this server to use payment-related features. You can
                  configure payment details later.
                </span>
              </span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="server-currency"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Currency code
              </label>
              <input
                id="server-currency"
                required
                maxLength={3}
                minLength={3}
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                placeholder="PHP"
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="server-timezone"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Timezone
              </label>
              <div className="relative">
                <Globe
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <input
                  id="server-timezone"
                  required
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                  placeholder="Asia/Manila"
                  className={`${inputClassName} pl-9`}
                />
              </div>
            </div>
          </div>

          {createError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              <CircleAlert size={17} className="mt-0.5 shrink-0" />
              <span>{createError}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={creating}
              className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Check size={17} />
                  Create server
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
