
export type GameAccessStatus = "blocked" | "whitelisted" | "revoked";

export type GameAccessReason =
  | "membership_expired"
  | "owner_revoked"
  | "player_banned"
  | "legacy_revoked";

export type PlayerMembership = {
  id: string;
  minecraft_username: string;
  status: "active" | "inactive" | "banned";
  payment_status: "unpaid" | "pending" | "paid" | "rejected" | "comped";
  game_access_status: GameAccessStatus;
  game_access_reason: GameAccessReason | null;
  membership_started_at: string | null;
  paid_through: string | null;
  membership_is_lifetime: boolean;
};

export type ServerMembershipInfo = {
  name: string;
  monthly_fee: number;
  currency_code: string;
  timezone: string;
  payment_enabled: boolean;
};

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
};

export type MembershipPaymentItem = {
  id: string;
  payment_id: string;
  offer_id: string | null;
  beneficiary_player_id: string | null;
  offer_name_snapshot: string;
  offer_type_snapshot: OfferType;
  offer_price_snapshot: number;
  offer_description_snapshot: string | null;
  duration_type_snapshot: OfferDurationType | null;
  duration_value_snapshot: number | null;
  pricing_model_snapshot: OfferPricingModel;
  pricing_input_type_snapshot: OfferPricingInputType;
  unit_price_snapshot: number | null;
  quantity_snapshot: number | null;
  unit_label_snapshot: string | null;
  buyer_input_snapshot: string | null;
  total_price_snapshot: number;
  player_minecraft_username_snapshot: string | null;
  player_discord_username_snapshot: string | null;
  created_at: string;
};

export type MembershipPayment = {
  id: string;
  amount: number;
  payment_method: string;
  payment_reference: string | null;
  description: string | null;
  receipt_path: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  reviewed_at: string | null;
  offer_id: string | null;
  offer_name_snapshot: string | null;
  offer_type_snapshot: OfferType | null;
  offer_price_snapshot: number | null;
  offer_description_snapshot: string | null;
  duration_type_snapshot: OfferDurationType | null;
  duration_value_snapshot: number | null;
  pricing_model_snapshot: OfferPricingModel;
  pricing_input_type_snapshot: OfferPricingInputType;
  unit_price_snapshot: number | null;
  quantity_snapshot: number | null;
  unit_label_snapshot: string | null;
  buyer_input_snapshot: string | null;
  total_price_snapshot: number | null;
  monthly_fee_snapshot: number | null;
  months_purchased: number | null;
  player_minecraft_username_snapshot?: string | null;
  items?: MembershipPaymentItem[];
};

export type SubscriptionPeriod = {
  id: string;
  server_id: string;
  player_id: string;
  offer_id: string;
  payment_id: string;
  starts_at: string;
  expires_at: string;
  created_at: string;
};

export const MAX_RECEIPT_SIZE = 5 * 1024 * 1024;

export const RECEIPT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function parseDateOnly(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const [year, month, day] = date.split("-").map(Number);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return timestamp;
}

function getValidTimezone(timezone: string): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return timezone;
  } catch {
    return "UTC";
  }
}

export function getTodayInTimezone(timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: getValidTimezone(timezone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  ) as Record<string, string>;

  return `${values.year}-${values.month}-${values.day}`;
}

export function formatDate(date: string | null, _timezone: string): string {
  if (!date) return "Not started";

  const timestamp = parseDateOnly(date);

  if (timestamp === null) return "Unknown date";

  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(timestamp));
}

export function formatDateTime(
  date: string | null,
  timezone: string,
): string {
  if (!date) return "Unknown date";

  const timestamp = new Date(date);

  if (Number.isNaN(timestamp.getTime())) return "Unknown date";

  try {
    return new Intl.DateTimeFormat("en-PH", {
      timeZone: getValidTimezone(timezone),
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(timestamp);
  } catch {
    return "Unknown date";
  }
}

export function formatMoney(amount: number, currency: string): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;

  try {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toFixed(2)}`;
  }
}

export function countLetters(value: string): number {
  return (value.match(/\p{L}/gu) ?? []).length;
}

export function isValidCustomText(value: string): boolean {
  return /^[A-Za-z0-9]+$/.test(value);
}

export function countCustomTextUnits(value: string): number {
  return isValidCustomText(value) ? value.length : 0;
}

export function calculateOfferEstimate(
  offer: Pick<ServerOffer, "price" | "pricing_model" | "pricing_input_type">,
  buyerInput: string,
  quantityInput: string,
): number | null {
  const unitPrice = Number(offer.price);

  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    return null;
  }

  if (offer.pricing_model !== "per_unit") {
    return unitPrice;
  }

  let quantity = 0;

  if (offer.pricing_input_type === "text") {
    if (!isValidCustomText(buyerInput)) {
      return null;
    }

    quantity = buyerInput.length;
  } else if (offer.pricing_input_type === "quantity") {
    quantity = Number(quantityInput);

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10000
    ) {
      return null;
    }
  } else {
    return null;
  }

  const total = unitPrice * quantity;

  return Number.isFinite(total) && total > 0 ? total : null;
}

export function hasValidMembership(
  player: PlayerMembership,
  today: string,
): boolean {
  if (player.membership_is_lifetime) return true;

  if (player.payment_status !== "paid" && player.payment_status !== "comped") {
    return false;
  }

  if (!player.paid_through) return false;

  const paidThrough = parseDateOnly(player.paid_through);
  const currentDate = parseDateOnly(today);

  if (paidThrough === null || currentDate === null) return false;

  return paidThrough > currentDate;
}

export function getMembershipStatus(player: PlayerMembership, today: string) {
  if (player.membership_is_lifetime) {
    return {
      label: "Lifetime",
      description: "Your lifetime membership has been approved.",
      style: "border-emerald-400/20 bg-emerald-400/10 text-emerald-400",
    };
  }

  const paidThrough = player.paid_through
    ? parseDateOnly(player.paid_through)
    : null;
  const currentDate = parseDateOnly(today);

  if (
    paidThrough !== null &&
    currentDate !== null &&
    paidThrough <= currentDate
  ) {
    return {
      label: "Expired",
      description: "Your membership coverage has ended.",
      style: "border-red-400/20 bg-red-400/10 text-red-400",
    };
  }

  switch (player.payment_status) {
    case "paid":
      if (!hasValidMembership(player, today)) {
        return {
          label: "Expired",
          description: "Your paid membership has no valid coverage date.",
          style: "border-red-400/20 bg-red-400/10 text-red-400",
        };
      }

      return {
        label: "Active",
        description: "Your membership payment has been approved.",
        style: "border-emerald-400/20 bg-emerald-400/10 text-emerald-400",
      };

    case "comped":
      if (!hasValidMembership(player, today)) {
        return {
          label: "Expired",
          description:
            "Your manually granted membership has no valid coverage date.",
          style: "border-red-400/20 bg-red-400/10 text-red-400",
        };
      }

      return {
        label: "Comped",
        description:
          "Your membership was manually granted by the server owner.",
        style: "border-sky-400/20 bg-sky-400/10 text-sky-400",
      };

    case "pending":
      return {
        label: "Payment pending",
        description: "Your payment is waiting for owner approval.",
        style: "border-amber-400/20 bg-amber-400/10 text-amber-400",
      };

    case "rejected":
      return {
        label: "Payment rejected",
        description: "Your latest payment was rejected.",
        style: "border-red-400/20 bg-red-400/10 text-red-400",
      };

    default:
      return {
        label: "Unpaid",
        description: "You do not have an approved membership payment yet.",
        style: "border-zinc-700 bg-zinc-800/70 text-zinc-300",
      };
  }
}

export function getDaysRemaining(
  paidThrough: string | null,
  today: string,
): number | null {
  if (!paidThrough) return null;

  const due = parseDateOnly(paidThrough);
  const current = parseDateOnly(today);

  if (due === null || current === null || due <= current) return null;

  return Math.ceil((due - current) / 86_400_000);
}

export function getActiveSubscriptionPeriod(
  periods: SubscriptionPeriod[],
  today: string,
): SubscriptionPeriod | null {
  const currentDate = parseDateOnly(today);

  if (currentDate === null) return null;

  return (
    periods
      .filter((period) => {
        const startsAt = parseDateOnly(period.starts_at);
        const expiresAt = parseDateOnly(period.expires_at);

        return (
          startsAt !== null &&
          expiresAt !== null &&
          startsAt <= currentDate &&
          expiresAt > currentDate
        );
      })
      .sort((a, b) => b.expires_at.localeCompare(a.expires_at))[0] ?? null
  );
}

export function getSubscriptionStatus(
  periods: SubscriptionPeriod[],
  today: string,
) {
  const currentDate = parseDateOnly(today);

  if (currentDate === null) {
    return {
      label: "Not subscribed",
      description: "Your subscription status is currently unavailable.",
      style: "border-zinc-700 bg-zinc-800/70 text-zinc-300",
      period: null,
    };
  }

  const activePeriod = getActiveSubscriptionPeriod(periods, today);

  if (activePeriod) {
    return {
      label: "Active",
      description: "Your subscription benefit is currently active.",
      style: "border-emerald-400/20 bg-emerald-400/10 text-emerald-400",
      period: activePeriod,
    };
  }

  const upcomingPeriod = periods
    .filter((period) => {
      const startsAt = parseDateOnly(period.starts_at);
      const expiresAt = parseDateOnly(period.expires_at);

      return (
        startsAt !== null &&
        expiresAt !== null &&
        startsAt > currentDate &&
        expiresAt > currentDate
      );
    })
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];

  if (upcomingPeriod) {
    return {
      label: "Scheduled",
      description: "Your subscription benefit is scheduled to begin.",
      style: "border-sky-400/20 bg-sky-400/10 text-sky-400",
      period: upcomingPeriod,
    };
  }

  const latestPeriod = periods
    .filter((period) => {
      const expiresAt = parseDateOnly(period.expires_at);
      return expiresAt !== null && expiresAt <= currentDate;
    })
    .sort((a, b) => b.expires_at.localeCompare(a.expires_at))[0];

  if (latestPeriod) {
    return {
      label: "Expired",
      description: "Your subscription coverage has ended.",
      style: "border-red-400/20 bg-red-400/10 text-red-400",
      period: latestPeriod,
    };
  }

  return {
    label: "Not subscribed",
    description: "You do not have an approved subscription yet.",
    style: "border-zinc-700 bg-zinc-800/70 text-zinc-300",
    period: null,
  };
}

export function getSubscriptionDaysRemaining(
  expiresAt: string | null,
  today: string,
): number | null {
  if (!expiresAt) return null;

  const expiry = parseDateOnly(expiresAt);
  const current = parseDateOnly(today);

  if (expiry === null || current === null || expiry <= current) return null;

  return Math.ceil((expiry - current) / 86_400_000);
}
