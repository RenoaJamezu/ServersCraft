import { useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";

const WARNING_EVIDENCE_BUCKET = "warning-evidence";
const WARNING_EVIDENCE_SIGNED_URL_SECONDS = 60 * 60;

export type PlayerWarningEvidence = {
  evidence_id: string;
  warning_id: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_by: string | null;
  created_at: string;
  signed_url: string;
};

export type PlayerWarning = {
  warning_id: string;
  server_id: string;
  player_id: string | null;
  player_id_snapshot: string;
  player_minecraft_username: string | null;
  reason: string;
  description: string;
  evidence_path: string | null;
  evidence: PlayerWarningEvidence[];
  issued_by: string | null;
  issued_by_username: string | null;
  created_at: string;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  dismissed_by: string | null;
  dismissed_by_username: string | null;
  dismissed_at: string | null;
};

type WarningEvidenceRecord = {
  evidence_id: string;
  warning_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_by: string | null;
  created_at: string;
};

export function useMembershipWarnings(
  serverId: string | undefined,
  playerId: string | undefined,
) {
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();

  const queryKey = useMemo(
    () => ["membership-warnings", userId, serverId, playerId] as const,
    [userId, serverId, playerId],
  );

  const {
    data: warnings,
    isPending,
    error,
  } = useQuery({
    queryKey,
    enabled: Boolean(userId && serverId && playerId),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<PlayerWarning[]> => {
      if (!serverId || !playerId || !userId) {
        throw new Error("Unable to identify your account or player.");
      }

      const { data: warningData, error: warningError } = await supabase.rpc(
        "get_server_player_warnings",
        {
          p_server_id: serverId,
          p_player_id: playerId,
        } as never,
      );

      if (warningError) throw warningError;

      const warningRecords = (warningData ?? []) as Omit<
        PlayerWarning,
        "evidence"
      >[];

      return Promise.all(
        warningRecords.map(async (warning): Promise<PlayerWarning> => {
          const { data: evidenceData, error: evidenceError } =
            await supabase.rpc("get_server_player_warning_evidence", {
              p_warning_id: warning.warning_id,
            } as never);

          if (evidenceError) throw evidenceError;

          const evidenceRecords = (evidenceData ??
            []) as WarningEvidenceRecord[];

          const evidence = await Promise.all(
            evidenceRecords.map(async (record) => {
              const { data: signedUrlData, error: signedUrlError } =
                await supabase.storage
                  .from(WARNING_EVIDENCE_BUCKET)
                  .createSignedUrl(
                    record.storage_path,
                    WARNING_EVIDENCE_SIGNED_URL_SECONDS,
                  );

              if (signedUrlError) throw signedUrlError;

              return {
                evidence_id: record.evidence_id,
                warning_id: record.warning_id,
                file_name: record.file_name,
                mime_type: record.mime_type,
                file_size: Number(record.file_size),
                uploaded_by: record.uploaded_by,
                created_at: record.created_at,
                signed_url: signedUrlData.signedUrl,
              };
            }),
          );

          return {
            ...warning,
            evidence,
          };
        }),
      );
    },
  });

  const acknowledgeMutation = useMutation({
    mutationFn: async (warningId: string) => {
      const { error: acknowledgeError } = await supabase.rpc(
        "acknowledge_server_player_warning",
        {
          p_warning_id: warningId,
        },
      );

      if (acknowledgeError) throw acknowledgeError;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
      toast.success("Warning acknowledged.");
    },
    onError: (mutationError) => {
      console.error("Unable to acknowledge warning:", mutationError);

      toast.error(
        mutationError instanceof Error
          ? mutationError.message
          : "Unable to acknowledge this warning. Please try again.",
      );
    },
  });

  useEffect(() => {
    if (!userId || !serverId || !playerId) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [userId, serverId, playerId, queryClient, queryKey]);

  return {
    warnings: warnings ?? [],
    loading: Boolean(userId && serverId && playerId && isPending),
    error: error
      ? error instanceof Error
        ? error.message
        : "Unable to load your warnings."
      : "",
    acknowledgeWarning: acknowledgeMutation.mutate,
    acknowledgingWarningId: acknowledgeMutation.isPending
      ? acknowledgeMutation.variables
      : null,
  };
}
