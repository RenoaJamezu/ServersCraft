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
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatExpenseDate(date: string, timezone = "Asia/Manila") {
  const parsedDate = new Date(`${date.slice(0, 10)}T12:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("en-PH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: timezone,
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

  return "Something went wrong. Please try again.";
}
