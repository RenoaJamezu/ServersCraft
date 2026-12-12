
export type OfferType = "membership" | "perk" | "product" | "subscription";

export type OfferDurationType = "days" | "months" | "lifetime";
export type OfferPricingModel = "fixed" | "per_unit";
export type OfferPricingInputType = "none" | "text" | "quantity";

export type ServerOffer = {
  id: string;
  server_id: string;
  name: string;
  description: string | null;
  offer_type: OfferType;
  price: number;
  pricing_model: OfferPricingModel;
  pricing_input_type: OfferPricingInputType;
  unit_label: string | null;
  duration_type: OfferDurationType | null;
  duration_value: number | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type OfferFormValues = {
  name: string;
  description: string;
  offer_type: OfferType;
  price: string;
  pricing_model: OfferPricingModel;
  pricing_input_type: OfferPricingInputType;
  unit_label: string;
  duration_type: OfferDurationType;
  duration_value: string;
  is_active: boolean;
};

export type OfferValidationErrors = Partial<
  Record<keyof OfferFormValues, string>
>;

export const OFFER_TYPE_OPTIONS: {
  value: OfferType;
  label: string;
  description: string;
}[] = [
    {
      value: "membership",
      label: "Membership",
      description: "Grants Minecraft server access for a selected duration.",
    },
    {
      value: "perk",
      label: "Perk",
      description: "A paid benefit or special privilege, such as a Custom Title.",
    },
    {
      value: "product",
      label: "Product",
      description: "A physical or digital product for players.",
    },
    {
      value: "subscription",
      label: "Subscription",
      description:
        "Provides access to a benefit or service, such as Notify Me, for a selected duration.",
    },
  ];

export const OFFER_DURATION_OPTIONS: {
  value: OfferDurationType;
  label: string;
}[] = [
    { value: "days", label: "Days" },
    { value: "months", label: "Months" },
    { value: "lifetime", label: "Lifetime" },
  ];

export const OFFER_PRICING_MODEL_OPTIONS: {
  value: OfferPricingModel;
  label: string;
  description: string;
}[] = [
    {
      value: "fixed",
      label: "Fixed price",
      description: "Players pay one set amount for the offer.",
    },
    {
      value: "per_unit",
      label: "Price per unit",
      description: "The total is calculated from the quantity requested.",
    },
  ];

export const OFFER_PRICING_INPUT_OPTIONS: {
  value: Exclude<OfferPricingInputType, "none">;
  label: string;
  description: string;
}[] = [
    {
      value: "text",
      label: "Custom text",
      description:
        "Players enter text. The quantity is calculated from the number of letters, excluding spaces, numbers, and punctuation.",
    },
    {
      value: "quantity",
      label: "Numeric quantity",
      description:
        "Players enter a quantity, such as the number of items they want to purchase.",
    },
  ];

export const DEFAULT_OFFER_FORM: OfferFormValues = {
  name: "",
  description: "",
  offer_type: "membership",
  price: "",
  pricing_model: "fixed",
  pricing_input_type: "none",
  unit_label: "",
  duration_type: "months",
  duration_value: "1",
  is_active: true,
};

function requiresFixedDuration(values: OfferFormValues): boolean {
  return (
    values.offer_type === "membership" || values.offer_type === "subscription"
  );
}

function supportsPerUnitPricing(offerType: OfferType): boolean {
  return offerType === "perk" || offerType === "product";
}

function validateDuration(
  values: OfferFormValues,
  errors: OfferValidationErrors,
  allowLifetime: boolean,
): void {
  if (allowLifetime && values.duration_type === "lifetime") {
    return;
  }

  if (!allowLifetime && values.duration_type === "lifetime") {
    errors.duration_type =
      "Subscriptions must have a fixed duration in days or months.";
    return;
  }

  const duration = Number(values.duration_value);

  if (!Number.isInteger(duration) || duration <= 0) {
    errors.duration_value = "Enter a valid whole number greater than zero.";
    return;
  }

  if (values.duration_type === "days" && duration > 36500) {
    errors.duration_value = "Duration cannot exceed 36,500 days.";
  } else if (values.duration_type === "months" && duration > 1200) {
    errors.duration_value = "Duration cannot exceed 1,200 months.";
  }
}

export function createOfferFormValues(
  offer?: ServerOffer | null,
): OfferFormValues {
  if (!offer) {
    return { ...DEFAULT_OFFER_FORM };
  }

  return {
    name: offer.name,
    description: offer.description ?? "",
    offer_type: offer.offer_type,
    price: String(offer.price),
    pricing_model: offer.pricing_model ?? "fixed",
    pricing_input_type: offer.pricing_input_type ?? "none",
    unit_label: offer.unit_label ?? "",
    duration_type: offer.duration_type ?? "months",
    duration_value:
      offer.duration_value !== null ? String(offer.duration_value) : "1",
    is_active: offer.is_active,
  };
}

export function validateOffer(values: OfferFormValues): OfferValidationErrors {
  const errors: OfferValidationErrors = {};

  const name = values.name.trim();
  const description = values.description.trim();
  const price = Number(values.price);

  if (name.length < 2) {
    errors.name = "Offer name must be at least 2 characters.";
  } else if (name.length > 80) {
    errors.name = "Offer name cannot exceed 80 characters.";
  }

  if (description.length > 2000) {
    errors.description = "Description cannot exceed 2,000 characters.";
  }

  if (!Number.isFinite(price) || price <= 0) {
    errors.price = "Enter a valid price greater than zero.";
  }

  if (values.pricing_model === "per_unit") {
    if (!supportsPerUnitPricing(values.offer_type)) {
      errors.pricing_model =
        "Per-unit pricing is only available for perks and products.";
    }

    if (
      values.pricing_input_type !== "text" &&
      values.pricing_input_type !== "quantity"
    ) {
      errors.pricing_input_type =
        "Choose how players will provide the quantity.";
    }

    const unitLabel = values.unit_label.trim();

    if (!unitLabel) {
      errors.unit_label = "Enter a unit label.";
    } else if (unitLabel.length > 30) {
      errors.unit_label = "Unit label cannot exceed 30 characters.";
    }
  }

  if (values.offer_type === "membership") {
    validateDuration(values, errors, true);
  }

  if (values.offer_type === "subscription") {
    validateDuration(values, errors, false);
  }

  return errors;
}

export function getOfferDurationLabel(
  offer: Pick<ServerOffer, "offer_type" | "duration_type" | "duration_value">,
): string {
  if (offer.offer_type === "perk" || offer.offer_type === "product") {
    return "No membership duration";
  }

  if (offer.offer_type === "membership" && offer.duration_type === "lifetime") {
    return "Lifetime";
  }

  if (
    !offer.duration_type ||
    offer.duration_type === "lifetime" ||
    !offer.duration_value ||
    offer.duration_value <= 0
  ) {
    return "Duration unavailable";
  }

  return formatDuration(offer.duration_value, offer.duration_type);
}

function formatDuration(value: number, type: "days" | "months"): string {
  const unit = type === "days" ? "day" : "month";

  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

export function getOfferTypeLabel(type: OfferType): string {
  switch (type) {
    case "membership":
      return "Membership";
    case "perk":
      return "Perk";
    case "product":
      return "Product";
    case "subscription":
      return "Subscription";
  }
}

export function formatOfferPrice(price: number, currencyCode: string): string {
  try {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(price);
  } catch {
    const formattedPrice = new Intl.NumberFormat("en-PH", {
      maximumFractionDigits: 2,
    }).format(price);

    return `${formattedPrice} ${currencyCode.trim().toUpperCase()}`;
  }
}

export function getOfferPricingLabel(
  offer: Pick<
    ServerOffer,
    "pricing_model" | "pricing_input_type" | "unit_label"
  >,
): string {
  if (offer.pricing_model !== "per_unit") {
    return "Fixed price";
  }

  const unitLabel = offer.unit_label?.trim() || "unit";

  return `Per ${unitLabel}`;
}

export function getOfferPayload(values: OfferFormValues) {
  const isMembership = values.offer_type === "membership";
  const needsDuration = requiresFixedDuration(values);
  const isLifetime = isMembership && values.duration_type === "lifetime";
  const usesPerUnitPricing =
    values.pricing_model === "per_unit" &&
    supportsPerUnitPricing(values.offer_type);

  return {
    name: values.name.trim(),
    description: values.description.trim(),
    offer_type: values.offer_type,
    price: Number(values.price),
    pricing_model: usesPerUnitPricing ? "per_unit" : "fixed",
    pricing_input_type: usesPerUnitPricing ? values.pricing_input_type : "none",
    unit_label: usesPerUnitPricing ? values.unit_label.trim() : null,
    duration_type:
      needsDuration && !isLifetime
        ? values.duration_type
        : isLifetime
          ? "lifetime"
          : null,
    duration_value:
      needsDuration && !isLifetime ? Number(values.duration_value) : null,
    is_active: values.is_active,
  };
}
