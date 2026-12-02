export type PaymentStatus = "pending" | "approved" | "rejected";

export type PaymentFilter = "all" | PaymentStatus;

export type PaymentRecord = {
  id: string;
  server_id: string;
  player_id: string;
  amount: number;
  monthly_fee_snapshot: number;
  months_purchased: number;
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

export function formatPaymentDate(value: string) {
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatPaymentMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: currency || "PHP",
  }).format(Number(value));
}

export function getPaymentErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}
