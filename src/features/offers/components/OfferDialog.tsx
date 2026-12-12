import { useEffect, useRef, type FormEvent } from "react";
import { CircleAlert, X } from "lucide-react";

import { Button, IconButton } from "../../../components/ui";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";
import {
  OFFER_DURATION_OPTIONS,
  OFFER_PRICING_INPUT_OPTIONS,
  OFFER_PRICING_MODEL_OPTIONS,
  OFFER_TYPE_OPTIONS,
  type OfferFormValues,
  type OfferPricingInputType,
  type OfferPricingModel,
  type OfferType,
} from "../utils/offerHelpers";

type OfferDialogProps = {
  editingOffer: { id: string; name: string } | null;
  form: OfferFormValues;
  saving: boolean;
  formError: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onUpdateForm: <K extends keyof OfferFormValues>(
    field: K,
    value: OfferFormValues[K],
  ) => void;
};

const inputClassName =
  "w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/10 focus-visible:ring-2 focus-visible:ring-emerald-400/30 disabled:cursor-not-allowed disabled:opacity-50";

const labelClassName = "mb-2 block text-sm font-medium text-zinc-300";

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export default function OfferDialog({
  editingOffer,
  form,
  saving,
  formError,
  onClose,
  onSubmit,
  onUpdateForm,
}: OfferDialogProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  const isMembership = form.offer_type === "membership";
  const isSubscription = form.offer_type === "subscription";
  const showsDuration = isMembership || isSubscription;
  const isLifetime = isMembership && form.duration_type === "lifetime";
  const supportsPerUnit =
    form.offer_type === "perk" || form.offer_type === "product";
  const isPerUnit = form.pricing_model === "per_unit";

  useBodyScrollLock(true);

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const firstInput = modalRef.current?.querySelector<HTMLElement>(
      "input:not([disabled]), textarea:not([disabled]), select:not([disabled])",
    );

    firstInput?.focus();

    return () => {
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    function handleModalKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();

        if (saving) return;

        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = modalRef.current;
      if (!dialog) return;

      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter(
        (element) => element.offsetWidth > 0 || element.offsetHeight > 0,
      );

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (
        event.shiftKey &&
        (document.activeElement === firstElement ||
          document.activeElement === dialog)
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleModalKeyDown);

    return () => {
      document.removeEventListener("keydown", handleModalKeyDown);
    };
  }, [saving, onClose]);

  function handleTypeChange(value: string) {
    const offerType = value as OfferType;

    onUpdateForm("offer_type", offerType);
    onUpdateForm("duration_type", "months");
    onUpdateForm("duration_value", "1");

    if (offerType === "membership" || offerType === "subscription") {
      onUpdateForm("pricing_model", "fixed");
      onUpdateForm("pricing_input_type", "none");
      onUpdateForm("unit_label", "");
    }
  }

  function handlePricingModelChange(value: string) {
    const pricingModel = value as OfferPricingModel;

    onUpdateForm("pricing_model", pricingModel);

    if (pricingModel === "fixed") {
      onUpdateForm("pricing_input_type", "none");
      onUpdateForm("unit_label", "");
    } else if (form.pricing_input_type === "none") {
      onUpdateForm("pricing_input_type", "text");
    }
  }

  function handlePricingInputChange(value: string) {
    onUpdateForm("pricing_input_type", value as OfferPricingInputType);
  }

  function handleDurationTypeChange(value: string) {
    onUpdateForm("duration_type", value as OfferFormValues["duration_type"]);
    onUpdateForm("duration_value", "1");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="offer-modal-title"
        aria-describedby="offer-modal-description"
        tabIndex={-1}
        className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl outline-none"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800 px-5 py-4 sm:px-6">
          <div>
            <h2
              id="offer-modal-title"
              className="text-base font-semibold text-zinc-100"
            >
              {editingOffer ? "Edit offer" : "Create offer"}
            </h2>

            <p
              id="offer-modal-description"
              className="mt-1 text-xs text-zinc-500"
            >
              Configure the price and details players will see.
            </p>
          </div>

          <IconButton
            icon={<X size={18} />}
            label="Close dialog"
            variant="ghost"
            size="md"
            onClick={onClose}
            disabled={saving}
          />
        </div>

        <form
          onSubmit={onSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
            <div>
              <label htmlFor="offer-name" className={labelClassName}>
                Offer name <span className="text-red-400">*</span>
              </label>

              <input
                id="offer-name"
                type="text"
                value={form.name}
                onChange={(event) => onUpdateForm("name", event.target.value)}
                maxLength={80}
                minLength={2}
                required
                disabled={saving}
                placeholder="e.g. VIP Membership"
                className={inputClassName}
              />

              <p className="mt-1.5 text-xs text-zinc-500">
                Between 2 and 80 characters.
              </p>
            </div>

            <div>
              <label htmlFor="offer-type" className={labelClassName}>
                Offer type <span className="text-red-400">*</span>
              </label>

              <select
                id="offer-type"
                value={form.offer_type}
                onChange={(event) => handleTypeChange(event.target.value)}
                disabled={saving}
                className={inputClassName}
              >
                {OFFER_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <p className="mt-1.5 text-xs text-zinc-500">
                {
                  OFFER_TYPE_OPTIONS.find(
                    (option) => option.value === form.offer_type,
                  )?.description
                }
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor="offer-description"
                  className="text-sm font-medium text-zinc-300"
                >
                  Description
                  <span className="ml-1 font-normal text-zinc-500">
                    (optional)
                  </span>
                </label>

                <span className="text-xs tabular-nums text-zinc-500">
                  {form.description.length}/2000
                </span>
              </div>

              <textarea
                id="offer-description"
                value={form.description}
                onChange={(event) =>
                  onUpdateForm("description", event.target.value)
                }
                rows={4}
                maxLength={2000}
                disabled={saving}
                placeholder="Describe what players receive with this offer..."
                className={`${inputClassName} min-h-24 resize-y leading-6`}
              />
            </div>

            {supportsPerUnit && (
              <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                <div>
                  <h3 className="text-sm font-medium text-zinc-200">
                    Pricing model
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    Choose whether players pay a fixed amount or a price based
                    on the units they request.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="offer-pricing-model"
                    className={labelClassName}
                  >
                    Pricing type
                  </label>

                  <select
                    id="offer-pricing-model"
                    value={form.pricing_model}
                    onChange={(event) =>
                      handlePricingModelChange(event.target.value)
                    }
                    disabled={saving}
                    className={inputClassName}
                  >
                    {OFFER_PRICING_MODEL_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <p className="mt-1.5 text-xs text-zinc-500">
                    {
                      OFFER_PRICING_MODEL_OPTIONS.find(
                        (option) => option.value === form.pricing_model,
                      )?.description
                    }
                  </p>
                </div>

                {isPerUnit && (
                  <>
                    <div>
                      <label
                        htmlFor="offer-pricing-input"
                        className={labelClassName}
                      >
                        How should players provide the quantity?
                      </label>

                      <select
                        id="offer-pricing-input"
                        value={form.pricing_input_type}
                        onChange={(event) =>
                          handlePricingInputChange(event.target.value)
                        }
                        disabled={saving}
                        className={inputClassName}
                      >
                        {OFFER_PRICING_INPUT_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>

                      <p className="mt-1.5 text-xs text-zinc-500">
                        {
                          OFFER_PRICING_INPUT_OPTIONS.find(
                            (option) =>
                              option.value === form.pricing_input_type,
                          )?.description
                        }
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="offer-unit-label"
                        className={labelClassName}
                      >
                        Unit label <span className="text-red-400">*</span>
                      </label>

                      <input
                        id="offer-unit-label"
                        type="text"
                        value={form.unit_label}
                        onChange={(event) =>
                          onUpdateForm("unit_label", event.target.value)
                        }
                        maxLength={30}
                        minLength={1}
                        required
                        disabled={saving}
                        placeholder={
                          form.pricing_input_type === "text"
                            ? "e.g. letter"
                            : "e.g. item"
                        }
                        className={inputClassName}
                      />

                      <p className="mt-1.5 text-xs text-zinc-500">
                        This label appears beside the price, for example "₱20
                        per letter".
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            <div>
              <label htmlFor="offer-price" className={labelClassName}>
                {isPerUnit ? "Price per unit" : "Price"}{" "}
                <span className="text-red-400">*</span>
              </label>

              <input
                id="offer-price"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={form.price}
                onChange={(event) => onUpdateForm("price", event.target.value)}
                required
                disabled={saving}
                placeholder="0.00"
                className={inputClassName}
              />

              <p className="mt-1.5 text-xs text-zinc-500">
                {isPerUnit
                  ? `Players pay this amount for each ${form.unit_label.trim() || "unit"}.`
                  : "Enter the amount players must pay for this offer."}
              </p>

              {isPerUnit && form.pricing_input_type === "text" && (
                <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                  <p className="text-sm font-medium text-emerald-300">
                    Letter-based pricing
                  </p>
                  <p className="mt-1 text-xs leading-5 text-zinc-400">
                    Players enter their custom text. Only alphabetic letters
                    count toward the price. Spaces, numbers, and punctuation are
                    excluded.
                  </p>
                  <p className="mt-2 text-xs font-medium text-zinc-300">
                    Example: "Cool Rank" = 8 letters.
                  </p>
                </div>
              )}

              {isPerUnit && form.pricing_input_type === "quantity" && (
                <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                  <p className="text-sm font-medium text-emerald-300">
                    Quantity-based pricing
                  </p>
                  <p className="mt-1 text-xs leading-5 text-zinc-400">
                    Players enter a whole-number quantity. The final amount is
                    calculated automatically from the unit price.
                  </p>
                </div>
              )}
            </div>

            {showsDuration && (
              <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                <div>
                  <h3 className="text-sm font-medium text-zinc-200">
                    {isMembership
                      ? "Membership duration"
                      : "Subscription duration"}
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    {isMembership
                      ? "Choose how long this membership remains valid after payment approval."
                      : "Choose how long the player keeps this subscription benefit after payment approval."}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="offer-duration-type"
                    className={labelClassName}
                  >
                    Duration type
                  </label>

                  <select
                    id="offer-duration-type"
                    value={form.duration_type}
                    onChange={(event) =>
                      handleDurationTypeChange(event.target.value)
                    }
                    disabled={saving}
                    className={inputClassName}
                  >
                    {OFFER_DURATION_OPTIONS.filter(
                      (option) => isMembership || option.value !== "lifetime",
                    ).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                {!isLifetime && (
                  <div>
                    <label
                      htmlFor="offer-duration-value"
                      className={labelClassName}
                    >
                      Number of {form.duration_type}
                    </label>

                    <input
                      id="offer-duration-value"
                      type="number"
                      min="1"
                      max={form.duration_type === "days" ? 36500 : 1200}
                      step="1"
                      inputMode="numeric"
                      value={form.duration_value}
                      onChange={(event) =>
                        onUpdateForm("duration_value", event.target.value)
                      }
                      required
                      disabled={saving}
                      placeholder="1"
                      className={inputClassName}
                    />

                    <p className="mt-1.5 text-xs text-zinc-500">
                      {form.duration_type === "days"
                        ? "Maximum: 36,500 days."
                        : "Maximum: 1,200 months."}
                    </p>
                  </div>
                )}

                {isLifetime && (
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <p className="text-sm font-medium text-emerald-300">
                      Lifetime membership
                    </p>
                    <p className="mt-1 text-xs leading-5 text-zinc-400">
                      This offer grants permanent membership after payment
                      approval. No expiration date will be assigned.
                    </p>
                  </div>
                )}
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  onUpdateForm("is_active", event.target.checked)
                }
                disabled={saving}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-700 bg-zinc-900 text-emerald-400 accent-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
              />

              <span>
                <span className="block text-sm font-medium text-zinc-200">
                  Active offer
                </span>
                <span className="mt-1 block text-xs leading-5 text-zinc-500">
                  Active offers are visible to eligible players and can be
                  selected for payment.
                </span>
              </span>
            </label>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
              >
                <CircleAlert
                  size={17}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0"
                />
                <p>{formError}</p>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-zinc-800 p-5 sm:flex-row sm:justify-end sm:px-6">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              loading={saving}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingOffer
                  ? "Save changes"
                  : "Create offer"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
