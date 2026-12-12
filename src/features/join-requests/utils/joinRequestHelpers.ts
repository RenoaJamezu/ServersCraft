
export type RequestStatus = "pending" | "approved" | "rejected";

export type StatusFilter = RequestStatus | "all";

export type MinecraftEdition = "java" | "bedrock";

export type ApplicationQuestionType =
  | "short_answer"
  | "long_answer"
  | "single_choice"
  | "multiple_choice"
  | "yes_no";

export type ApplicationAnswerValue = string | string[] | boolean | null;

export type ApplicationAnswer = {
  question_id: string;
  prompt: string;
  description: string | null;
  question_type: ApplicationQuestionType;
  is_required: boolean;
  options: string[];
  answer: ApplicationAnswerValue;
};

export type JoinRequest = {
  request_id: string;
  applicant_username: string;
  minecraft_username: string;
  minecraft_edition: MinecraftEdition | null;
  discord_username: string | null;
  message: string | null;
  status: RequestStatus;
  player_id: string | null;
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  application_answers: ApplicationAnswer[];
};

export type ServerRecord = {
  id: string;
  name: string;
};

export function getErrorMessage(error: unknown): string {
  if (typeof error === "string" && error.trim()) {
    return error;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function statusClasses(status: RequestStatus): string {
  switch (status) {
    case "pending":
      return "border-amber-500/20 bg-amber-500/10 text-amber-400";
    case "approved":
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";
    case "rejected":
      return "border-red-500/20 bg-red-500/10 text-red-400";
  }
}
