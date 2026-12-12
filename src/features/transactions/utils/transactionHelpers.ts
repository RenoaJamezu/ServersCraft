
export type PaymentStatus = "pending" | "approved" | "rejected";

export type TransactionFilter = "all" | "player_payment" | "manual_income";

export type PaymentStatusFilter = "all" | PaymentStatus;

export type PlayerPaymentRecord = {
  id: string;
  server_id: string;
  player_id: string;
  amount: number;
  monthly_fee_snapshot: number;
  months_purchased: number;
  payment_method: string;
  status: PaymentStatus;
  description: string | null;
  receipt_path: string | null;
  created_at: string;
  reviewed_at: string | null;
  player_username: string;
};

export type ManualIncomeRecord = {
  id: string;
  server_id: string;
  amount: number;
  date_received: string;
  description: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type TransactionRecord = {
  id: string;
  type: "player_payment" | "manual_income";
  amount: number;
  date: string;
  description: string;
  status: PaymentStatus | "recorded";
  player_username?: string;
  payment_method?: string;
  months_purchased?: number;
  notes?: string | null;
};

export type TransactionStats = {
  totalIncome: number;
  monthlyIncome: number;
  approvedPayments: number;
  pendingPayments: number;
  manualIncomeCount: number;
};

export function formatCurrency(amount: number, currencyCode = "PHP"): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;

  try {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  }
}

export function formatTransactionDate(
  date: string,
  timezone = "Asia/Manila",
): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "—";
  }

  try {
    return new Intl.DateTimeFormat("en-PH", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: timezone,
    }).format(parsedDate);
  } catch {
    return new Intl.DateTimeFormat("en-PH", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Manila",
    }).format(parsedDate);
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export function getPaymentStatusClasses(status: PaymentStatus): string {
  switch (status) {
    case "approved":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-400";
    case "pending":
      return "border-amber-400/20 bg-amber-400/10 text-amber-400";
    case "rejected":
      return "border-red-400/20 bg-red-400/10 text-red-400";
  }
}
