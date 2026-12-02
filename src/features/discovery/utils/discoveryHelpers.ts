export type ServerRecord = {
  server_id: string;
  name: string;
  slug: string;
  description: string | null;
  currency_code: string;
  monthly_fee: number;
  owner_username: string;
};

export type ApplicationRecord = {
  server_id: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  created_at: string;
};

export type MembershipRecord = {
  server_id: string;
  access_status: "active" | "banned" | "removed" | "left";
  membership_kind: "player" | "staff" | "owner";
};

export type ApplicationForm = {
  minecraftUsername: string;
  discordUsername: string;
  message: string;
};

export const APPLICATION_INPUT_CLASS_NAME =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15";

export function formatFee(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "An unexpected error occurred. Please try again.";
}
