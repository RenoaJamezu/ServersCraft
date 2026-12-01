export type PlayerMembership = {
  id: string;
  minecraft_username: string;
  status: "active" | "inactive" | "banned";
  payment_status: "unpaid" | "pending" | "paid" | "rejected";
  game_access_status: "blocked" | "granted" | "revoked";
  membership_started_at: string | null;
  paid_through: string | null;
};

export type ServerMembershipInfo = {
  name: string;
  monthly_fee: number;
  currency_code: string;
  timezone: string;
  payment_enabled: boolean;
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
};

export const MAX_RECEIPT_SIZE = 5 * 1024 * 1024;

export const RECEIPT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function getTodayInTimezone(timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

export function formatDate(date: string | null, timezone: string) {
  if (!date) return "Not started";

  const [year, month, day] = date.split("-").map(Number);

  return new Intl.DateTimeFormat("en-PH", {
    timeZone: timezone,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function getMembershipStatus(player: PlayerMembership, today: string) {
  if (player.paid_through && player.paid_through <= today) {
    return {
      label: "Expired",
      description: "Your membership coverage has ended.",
      style: "border-red-400/20 bg-red-400/10 text-red-400",
    };
  }

  switch (player.payment_status) {
    case "paid":
      return {
        label: "Active",
        description: "Your membership payment has been approved.",
        style: "border-emerald-400/20 bg-emerald-400/10 text-emerald-400",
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

export function getDaysRemaining(paidThrough: string | null, today: string) {
  if (!paidThrough || paidThrough <= today) return null;

  const due = new Date(`${paidThrough}T00:00:00Z`).getTime();
  const current = new Date(`${today}T00:00:00Z`).getTime();

  return Math.ceil((due - current) / 86_400_000);
}
