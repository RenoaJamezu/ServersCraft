
export type ReportPeriod =
  | "this_month"
  | "last_month"
  | "this_year"
  | "all_time";

export type ReportRecordType = "player_payment" | "manual_income" | "expense";

export type ReportRecord = {
  id: string;
  type: ReportRecordType;
  amount: number;
  date: string;
  description: string;
};

export type MonthlyReport = {
  month: string;
  income: number;
  expenses: number;
  profit: number;
};

export type ReportSummary = {
  totalIncome: number;
  playerPaymentIncome: number;
  manualIncome: number;
  totalExpenses: number;
  netProfit: number;
  approvedPaymentCount: number;
  manualIncomeCount: number;
  expenseCount: number;
};

export type DateRange = {
  start: string | null;
  end: string | null;
};

function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function getErrorMessage(error: unknown): string {
  if (typeof error === "string" && error.trim()) {
    return error;
  }

  if (error instanceof Error) return error.message;

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Something went wrong while loading reports.";
}

export function getDateInTimezone(
  date: Date,
  timezone = "Asia/Manila",
): string {
  if (Number.isNaN(date.getTime())) {
    throw new Error("Unable to determine the report date.");
  }

  let parts: Intl.DateTimeFormatPart[];

  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
  } catch {
    throw new Error(
      "The server timezone is invalid. Please check server settings.",
    );
  }

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Unable to determine the report date.");
  }

  return `${year}-${month}-${day}`;
}

export function getDateRange(
  period: ReportPeriod,
  timezone = "Asia/Manila",
  now = new Date(),
): DateRange {
  if (period === "all_time") {
    return { start: null, end: null };
  }

  const today = getDateInTimezone(now, timezone);
  const [year, month] = today.split("-").map(Number);

  if (period === "this_month") {
    return {
      start: `${year}-${String(month).padStart(2, "0")}-01`,
      end: today,
    };
  }

  if (period === "last_month") {
    const lastMonthDate = new Date(Date.UTC(year, month - 2, 1));
    const lastYear = lastMonthDate.getUTCFullYear();
    const lastMonth = lastMonthDate.getUTCMonth() + 1;

    const lastMonthEnd = new Date(Date.UTC(year, month - 1, 0))
      .toISOString()
      .slice(0, 10);

    return {
      start: `${lastYear}-${String(lastMonth).padStart(2, "0")}-01`,
      end: lastMonthEnd,
    };
  }

  return {
    start: `${year}-01-01`,
    end: today,
  };
}

export function isDateInRange(date: string, range: DateRange): boolean {
  const normalizedDate = date.slice(0, 10);

  if (!isValidDateOnly(normalizedDate)) {
    return false;
  }

  if (range.start && normalizedDate < range.start) return false;
  if (range.end && normalizedDate > range.end) return false;

  return true;
}

export function formatReportCurrency(
  amount: number,
  currencyCode = "PHP",
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;

  try {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${currencyCode} ${safeAmount.toFixed(2)}`;
  }
}

export function formatReportDate(
  date: string,
  _timezone = "Asia/Manila",
): string {
  const normalizedDate = date.slice(0, 10);

  if (!isValidDateOnly(normalizedDate)) {
    return date;
  }

  const [year, month, day] = normalizedDate.split("-").map(Number);
  const parsedDate = new Date(Date.UTC(year, month - 1, day));

  return new Intl.DateTimeFormat("en-PH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsedDate);
}

export function formatMonthLabel(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);

  if (
    !/^\d{4}-\d{2}$/.test(month) ||
    !Number.isInteger(year) ||
    !Number.isInteger(monthNumber) ||
    monthNumber < 1 ||
    monthNumber > 12
  ) {
    return month;
  }

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
}
