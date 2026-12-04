export type PlayerStatus = "active" | "inactive" | "banned";

export type StatusFilter = "all" | PlayerStatus | "expired";

export type PlayerRecord = {
  id: string;
  server_id: string;
  minecraft_username: string;
  discord_username: string | null;
  status: PlayerStatus;
  joined_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  paid_through: string | null;
};

export type ServerRecord = {
  id: string;
  name: string;
};

export type PlayerFormValues = {
  minecraft_username: string;
  discord_username: string;
  joined_at: string;
  notes: string;
};

export type PlayerStats = {
  total: number;
  active: number;
  inactive: number;
  banned: number;
  expired: number;
};

export function getLocalDateString(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function createInitialFormValues(): PlayerFormValues {
  return {
    minecraft_username: "",
    discord_username: "",
    joined_at: getLocalDateString(),
    notes: "",
  };
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

export function formatDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return value;

  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return value;
  }

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function isDuplicatePlayerError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;

  if ("code" in error && error.code === "23505") {
    return true;
  }

  const message = getErrorMessage(error, "").toLowerCase();

  return (
    message.includes("players_server_minecraft_username_unique_idx") ||
    message.includes("duplicate key") ||
    message.includes("unique constraint")
  );
}
