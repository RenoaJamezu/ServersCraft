import { useEffect, useState } from "react";
import { supabase } from "../../../utils/supabase";

export type ServerWorkspaceRecord = {
  id: string;
  owner_user_id: string;
  name: string;
  slug: string;
  description: string | null;
  payment_enabled: boolean;
  currency_code: string;
  timezone: string;
  status: string;
  created_at: string;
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

  return "Unable to load this server.";
}

export function useServerWorkspace(serverId: string | undefined) {
  const [server, setServer] = useState<ServerWorkspaceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadServer() {
      if (!serverId) {
        setError("Invalid server address.");
        setServer(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const { data, error: queryError } = await supabase
          .from("servers")
          .select(
            "id, owner_user_id, name, slug, description, payment_enabled, currency_code, timezone, status, created_at",
          )
          .eq("id", serverId)
          .maybeSingle();

        if (queryError) throw queryError;

        if (!data) {
          throw new Error(
            "This server doesn't exist or you don't have permission to access it.",
          );
        }

        if (!cancelled) {
          setServer(data as ServerWorkspaceRecord);
        }
      } catch (err) {
        console.error("Unable to load server:", err);

        if (!cancelled) {
          setError(getErrorMessage(err));
          setServer(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadServer();

    return () => {
      cancelled = true;
    };
  }, [serverId]);

  return { server, loading, error };
}
