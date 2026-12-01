import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../utils/supabase";

export type ServerRecord = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  payment_enabled: boolean;
  currency_code: string;
  timezone: string;
  status: string;
  created_at: string;
};

export type CreateServerInput = {
  name: string;
  slug: string;
  description: string;
  paymentEnabled: boolean;
  currency: string;
  timezone: string;
};

function getErrorMessage(error: unknown): string {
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

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function validateServer(input: CreateServerInput): string | null {
  const normalizedName = input.name.trim();
  const normalizedSlug = createSlug(input.slug);
  const normalizedCurrency = input.currency.trim().toUpperCase();
  const normalizedTimezone = input.timezone.trim();

  if (normalizedName.length < 2 || normalizedName.length > 80) {
    return "Server name must contain 2–80 characters.";
  }

  if (
    normalizedSlug.length < 3 ||
    normalizedSlug.length > 60 ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(normalizedSlug)
  ) {
    return "Slug must be 3–60 characters and contain lowercase letters, numbers, and hyphens.";
  }

  if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
    return "Currency must be a valid 3-letter currency code.";
  }

  if (!normalizedTimezone) {
    return "Timezone is required.";
  }

  return null;
}

export function useServers() {
  const [servers, setServers] = useState<ServerRecord[]>([]);
  const [loadingServers, setLoadingServers] = useState(true);
  const [serversError, setServersError] = useState("");

  const loadServers = useCallback(async () => {
    setLoadingServers(true);
    setServersError("");

    try {
      const { data, error } = await supabase
        .from("servers")
        .select(
          "id, name, slug, description, payment_enabled, currency_code, timezone, status, created_at",
        )
        .neq("status", "deleted")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setServers((data ?? []) as ServerRecord[]);
    } catch (error) {
      console.error("Unable to load servers:", error);
      setServersError(getErrorMessage(error));
    } finally {
      setLoadingServers(false);
    }
  }, []);

  useEffect(() => {
    void loadServers();
  }, [loadServers]);

  const createServer = useCallback(
    async (input: CreateServerInput): Promise<string | null> => {
      const validationError = validateServer(input);

      if (validationError) return validationError;

      const normalizedName = input.name.trim();
      const normalizedSlug = createSlug(input.slug);
      const normalizedCurrency = input.currency.trim().toUpperCase();
      const normalizedTimezone = input.timezone.trim();

      try {
        const { error } = await supabase.rpc("create_server", {
          p_name: normalizedName,
          p_slug: normalizedSlug,
          p_description: input.description.trim() || null,
          p_payment_enabled: input.paymentEnabled,
          p_currency_code: normalizedCurrency,
          p_timezone: normalizedTimezone,
        });

        if (error) throw error;

        await loadServers();
        return null;
      } catch (error) {
        console.error("Unable to create server:", error);

        const message = getErrorMessage(error);

        if (
          message.toLowerCase().includes("duplicate") ||
          message.toLowerCase().includes("unique")
        ) {
          return "This server URL is already taken. Please choose another slug.";
        }

        return message;
      }
    },
    [loadServers],
  );

  return {
    servers,
    loadingServers,
    serversError,
    loadServers,
    createServer,
  };
}
