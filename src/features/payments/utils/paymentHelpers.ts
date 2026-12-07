export type PaymentStatus = "pending" | "approved" | "rejected";

export type PaymentFilter = "all" | PaymentStatus;

export type PaymentOfferType =
  | "membership"
  | "perk"
  | "product"
  | "subscription";

export type PaymentDurationType = "days" | "months" | "lifetime";

export type PaymentPricingModel = "fixed" | "per_unit";

export type PaymentPricingInputType = "none" | "text" | "quantity";

export type SubscriptionPaymentPeriod = {
  starts_at: string;
  expires_at: string;
};

export type PaymentRecord = {
  id: string;
  server_id: string;
  player_id: string | null;

  // Preserved player identity after the player record is deleted.
  player_id_snapshot?: string | null;
  player_user_id_snapshot?: string | null;
  player_minecraft_username_snapshot?: string | null;
  player_discord_username_snapshot?: string | null;

  amount: number;

  // Legacy membership payment fields; null for offer payments.
  monthly_fee_snapshot: number | null;
  months_purchased: number | null;

  // Immutable offer details; null for legacy membership payments.
  offer_id?: string | null;
  offer_name_snapshot?: string | null;
  offer_type_snapshot?: PaymentOfferType | null;
  offer_price_snapshot?: number | null;
  offer_description_snapshot?: string | null;
  duration_type_snapshot?: PaymentDurationType | null;
  duration_value_snapshot?: number | null;

  // Immutable pricing and buyer customization details.
  pricing_model_snapshot?: PaymentPricingModel;
  pricing_input_type_snapshot?: PaymentPricingInputType;
  unit_price_snapshot?: number | null;
  quantity_snapshot?: number | null;
  unit_label_snapshot?: string | null;
  buyer_input_snapshot?: string | null;
  total_price_snapshot?: number | null;

  // Present for approved subscription payments with a created period.
  subscription_period?: SubscriptionPaymentPeriod | null;

  payment_method: string;
  payment_reference: string | null;
  status: PaymentStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  receipt_path: string | null;
  description: string | null;
};

export type PlayerRecord = {
  id: string;
  minecraft_username: string;
  discord_username: string | null;
};

export type ServerRecord = {
  id: string;
  name: string;
  owner_user_id: string;
  currency_code: string;
};

export const PAYMENT_FILTERS: {
  label: string;
  value: PaymentFilter;
}[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
];

const PAYMENT_DATE_FORMATTER = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatPaymentDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return PAYMENT_DATE_FORMATTER.format(date);
}

export function formatPaymentMoney(value: number, currency: string) {
  const amount = Number(value);
  const currencyCode = currency?.trim().toUpperCase() || "PHP";

  if (!Number.isFinite(amount)) {
    return "—";
  }

  try {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: currencyCode,
    }).format(amount);
  } catch {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(amount);
  }
}

export function getPaymentErrorMessage(error: unknown) {
  if (typeof error === "string" && error.trim()) {
    return error;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message;
  }

  return "Something went wrong.";
}
