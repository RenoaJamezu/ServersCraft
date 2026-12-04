export type ExpenseRecord = {
  id: string;
  server_id: string;
  amount: number;
  date_incurred: string;
  description: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ExpenseTransaction = {
  id: string;
  amount: number;
  date: string;
  description: string;
  notes: string | null;
};

export type ExpenseStats = {
  totalExpenses: number;
  monthlyExpenses: number;
  expenseCount: number;
};

export function formatExpenseCurrency(amount: number, currencyCode = "PHP") {
  const normalizedAmount = Number.isFinite(amount) ? amount : 0;

  try {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(normalizedAmount);
  } catch {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(normalizedAmount);
  }
}

export function formatExpenseDate(date: string, _timezone = "Asia/Manila") {
  const dateValue = date.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);

  if (!match) return date;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const parsedDate = new Date(Date.UTC(year, month - 1, day));

  if (
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    return date;
  }

  return new Intl.DateTimeFormat("en-PH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsedDate);
}

export function getExpenseErrorMessage(error: unknown): string {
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

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return "Something went wrong. Please try again.";
}
