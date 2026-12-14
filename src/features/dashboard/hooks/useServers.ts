import { useCallback, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";

export type ServerAccessType = "owner" | "staff" | "player" | "banned";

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
  owner_username: string;
  access_type: ServerAccessType;
  /** Optional banner; loaded separately so the list never depends on it. */
  image_url?: string | null;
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
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();

  const queryKey = useMemo(() => ["servers", userId] as const, [userId]);

  const {
    data: servers = [],
    isPending,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(userId),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ServerRecord[]> => {
      const { data, error } = await supabase.rpc("list_accessible_servers");

      if (error) throw error;

      const accessibleServers = (data ?? []) as ServerRecord[];

      if (accessibleServers.length === 0) return accessibleServers;

      // Banner images are decorative: if this lookup fails, the list still loads.
      const { data: imageRows, error: imageError } = await supabase
        .from("servers")
        .select("id, image_url")
        .in(
          "id",
          accessibleServers.map((server) => server.id),
        );

      if (imageError) {
        console.error("Unable to load server banners:", imageError);
        return accessibleServers;
      }

      const imageById = new Map(
        (imageRows ?? []).map((row) => [
          row.id as string,
          (row.image_url as string | null) ?? null,
        ]),
      );

      return accessibleServers.map((server) => ({
        ...server,
        image_url: imageById.get(server.id) ?? null,
      }));
    },
  });

  const loadServers = useCallback(async () => {
    await refetch();
  }, [refetch]);

  useEffect(() => {
    if (!userId) return;

    let active = true;

    const refreshSilently = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`servers-list-realtime-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "servers",
        },
        refreshSilently,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Servers realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient, queryKey]);

  useEffect(() => {
    if (!userId) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [userId, queryClient, queryKey]);

  const createServer = useCallback(
    async (input: CreateServerInput): Promise<string | null> => {
      const validationError = validateServer(input);

      if (validationError) return validationError;

      if (!userId) {
        return "You must be signed in to create a server.";
      }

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

        await refetch();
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
    [userId, refetch],
  );

  return {
    servers,
    loadingServers: Boolean(userId && isPending),
    serversError: queryError ? getErrorMessage(queryError) : "",
    loadServers,
    createServer,
  };
}
