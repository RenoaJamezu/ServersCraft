export type MinecraftEdition = "java" | "bedrock";

export type ServerRecord = {
  server_id: string;
  name: string;
  slug: string;
  description: string | null;
  currency_code: string;
  monthly_fee: number;
  image_url: string | null;
  logo_url: string | null;
  owner_username: string;
  is_owner: boolean;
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

export type ApplicationQuestionType =
  | "short_answer"
  | "long_answer"
  | "single_choice"
  | "multiple_choice"
  | "yes_no";

export type ApplicationQuestion = {
  question_id: string;
  prompt: string;
  description: string | null;
  question_type: ApplicationQuestionType;
  is_required: boolean;
  options: string[];
  sort_order: number;
};

export type ApplicationAnswerValue = string | string[] | boolean;

export type ApplicationAnswers = Record<string, ApplicationAnswerValue>;

export type ApplicationForm = {
  minecraftUsername: string;
  minecraftEdition: MinecraftEdition | "";
  discordUsername: string;
  message: string;
  answers: ApplicationAnswers;
};

export const APPLICATION_INPUT_CLASS_NAME =
  "h-11 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15";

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
