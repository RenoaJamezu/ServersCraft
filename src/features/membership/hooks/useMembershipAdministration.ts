import { useCallback, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import type { PlayerMembership } from "../utils/membershipHelpers";

export type MinecraftEdition = "java" | "bedrock";

export type MembershipAdministrationPlayer = PlayerMembership & {
  server_id: string;
  user_id: string | null;
  discord_username: string | null;
  minecraft_edition: MinecraftEdition | null;
};

export type MembershipAdministrationServer = {
  id: string;
  name: string;
  currency_code: string;
  timezone: string;
  monthly_fee: number;
};

export type MembershipAdministrationSubscription = {
  subscription_period_id: string;
  player_id: string;
  minecraft_username: string;
  offer_name: string;
  starts_at: string;
  expires_at: string;
};

export type MembershipAdministrationWarningEvidence = {
  id: string;
  warning_id: string;
  server_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_by: string | null;
  created_at: string;
  signed_url: string;
};

export type MembershipAdministrationWarning = {
  warning_id: string;
  server_id: string;
  player_id: string | null;
  player_id_snapshot: string;
  player_minecraft_username: string | null;
  reason: string;
  description: string;
  evidence_path: string | null;
  evidence: MembershipAdministrationWarningEvidence[];
  issued_by: string | null;
  issued_by_username: string | null;
  created_at: string;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  dismissed_by: string | null;
  dismissed_by_username: string | null;
  dismissed_at: string | null;
};

export type MembershipDurationType = "days" | "months" | "lifetime";

type MembershipAdministrationData = {
  server: MembershipAdministrationServer;
  players: MembershipAdministrationPlayer[];
  subscriptions: MembershipAdministrationSubscription[];
  warnings: MembershipAdministrationWarning[];
};

const WARNING_EVIDENCE_BUCKET = "warning-evidence";
const WARNING_EVIDENCE_MAX_SIZE = 5 * 1024 * 1024;
const WARNING_EVIDENCE_SIGNED_URL_SECONDS = 60 * 60;

const WARNING_EVIDENCE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

type WarningEvidenceRegistration = {
  id: string;
  warning_id: string;
  server_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_by: string | null;
  created_at: string;
};

const getQueryKey = (
  serverId?: string,
  userId?: string,
  canViewWarnings = false,
) => ["membership-administration", serverId, userId, canViewWarnings];

function sanitizeEvidenceFileName(fileName: string) {
  const sanitized = fileName
    .normalize("NFKC")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 180);

  return sanitized || "evidence";
}

async function getWarningEvidence(
  warningId: string,
): Promise<MembershipAdministrationWarningEvidence[]> {
  const { data, error } = await supabase.rpc(
    "get_server_player_warning_evidence",
    {
      p_warning_id: warningId,
    },
  );

  if (error) throw error;

  const records = (data ?? []) as WarningEvidenceRegistration[];

  const results = await Promise.all(
    records.map(async (record) => {
      try {
        const { data: signedUrlData, error: signedUrlError } =
          await supabase.storage
            .from(WARNING_EVIDENCE_BUCKET)
            .createSignedUrl(
              record.storage_path,
              WARNING_EVIDENCE_SIGNED_URL_SECONDS,
            );

        if (signedUrlError) throw signedUrlError;

        return {
          ...record,
          signed_url: signedUrlData.signedUrl,
        };
      } catch (error) {
        console.error(
          `Unable to generate signed URL for warning evidence ${record.id}:`,
          error,
        );

        return null;
      }
    }),
  );

  return results.filter(
    (evidence): evidence is MembershipAdministrationWarningEvidence =>
      evidence !== null,
  );
}

export function useMembershipAdministration(
  serverId?: string,
  canViewWarnings = false,
) {
  const { user } = useAuth();
  const userId = user?.id;

  const queryClient = useQueryClient();
  const queryKey = getQueryKey(serverId, userId, canViewWarnings);

  const query = useQuery({
    queryKey,
    enabled: Boolean(serverId && userId),
    queryFn: async (): Promise<MembershipAdministrationData> => {
      if (!serverId || !userId) {
        throw new Error("A server ID and authenticated user are required.");
      }

      const [serverResult, playersResult, subscriptionsResult] =
        await Promise.all([
          supabase
            .from("servers")
            .select("id, name, currency_code, timezone, monthly_fee")
            .eq("id", serverId)
            .single(),

          supabase
            .from("players")
            .select(
              `
              id,
              server_id,
              user_id,
              minecraft_username,
              minecraft_edition,
              discord_username,
              status,
              payment_status,
              game_access_status,
              game_access_reason,
              membership_started_at,
              paid_through,
              membership_is_lifetime
            `,
            )
            .eq("server_id", serverId)
            .order("minecraft_username", { ascending: true }),

          supabase.rpc("get_server_member_active_subscriptions", {
            p_server_id: serverId,
          }),
        ]);

      if (serverResult.error) throw serverResult.error;
      if (playersResult.error) throw playersResult.error;
      if (subscriptionsResult.error) throw subscriptionsResult.error;

      let warnings: MembershipAdministrationWarning[] = [];

      if (canViewWarnings) {
        const { data, error } = await supabase.rpc(
          "get_server_player_warnings",
          {
            p_server_id: serverId,
            p_player_id: null,
          },
        );

        if (error) throw error;

        const warningRecords = (data ?? []) as Omit<
          MembershipAdministrationWarning,
          "evidence"
        >[];

        warnings = await Promise.all(
          warningRecords.map(async (warning) => {
            let evidence: MembershipAdministrationWarningEvidence[] = [];

            try {
              evidence = await getWarningEvidence(warning.warning_id);
            } catch (evidenceError) {
              console.error(
                `Unable to load evidence for warning ${warning.warning_id}:`,
                evidenceError,
              );
            }

            return {
              ...warning,
              evidence_path: warning.evidence_path ?? null,
              evidence,
            };
          }),
        );
      }

      return {
        server: serverResult.data as MembershipAdministrationServer,
        players: playersResult.data as MembershipAdministrationPlayer[],
        subscriptions:
          subscriptionsResult.data as MembershipAdministrationSubscription[],
        warnings,
      };
    },
  });

  const invalidateMembershipData = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: getQueryKey(serverId, userId, canViewWarnings),
    });
  }, [queryClient, serverId, userId, canViewWarnings]);

  const grantMembershipMutation = useMutation({
    mutationFn: async ({
      playerId,
      durationType,
      durationValue,
    }: {
      playerId: string;
      durationType: MembershipDurationType;
      durationValue?: number;
    }) => {
      const { error } = await supabase.rpc("owner_grant_player_membership", {
        p_player_id: playerId,
        p_duration_type: durationType,
        p_duration_value: durationValue ?? null,
      });

      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Membership granted successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to grant membership.");
    },
  });

  const expireMembershipMutation = useMutation({
    mutationFn: async (playerId: string) => {
      const { error } = await supabase.rpc("owner_expire_player_membership", {
        p_player_id: playerId,
      });

      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Membership expired successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to expire membership.");
    },
  });

  const grantGameAccessMutation = useMutation({
    mutationFn: async (playerId: string) => {
      const { error } = await supabase.rpc("grant_player_game_access", {
        p_player_id: playerId,
      });

      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Game access granted successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to grant game access.");
    },
  });

  const revokeGameAccessMutation = useMutation({
    mutationFn: async (playerId: string) => {
      const { error } = await supabase.rpc("revoke_player_game_access", {
        p_player_id: playerId,
      });

      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Game access revoked successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to revoke game access.");
    },
  });

  const banPlayerMutation = useMutation({
    mutationFn: async (playerId: string) => {
      const { error } = await supabase.rpc("owner_ban_player", {
        p_player_id: playerId,
      });

      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Player banned successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to ban player.");
    },
  });

  const unbanPlayerMutation = useMutation({
    mutationFn: async (playerId: string) => {
      const { error } = await supabase.rpc("owner_unban_player", {
        p_player_id: playerId,
      });

      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Player unbanned successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to unban player.");
    },
  });

  const createWarningMutation = useMutation({
    mutationFn: async ({
      playerId,
      reason,
      description,
      evidencePath,
    }: {
      playerId: string;
      reason: string;
      description: string;
      evidencePath?: string | null;
    }) => {
      if (!serverId) {
        throw new Error("A server ID is required.");
      }

      const { data, error } = await supabase.rpc(
        "create_server_player_warning",
        {
          p_server_id: serverId,
          p_player_id: playerId,
          p_reason: reason,
          p_description: description,
          p_evidence_path: evidencePath ?? null,
        },
      );

      if (error) throw error;

      if (typeof data !== "string" || !data) {
        throw new Error("Warning was created but no warning ID was returned.");
      }

      return data;
    },
    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Player warning issued successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to issue player warning.");
    },
  });

  const uploadWarningEvidenceMutation = useMutation({
    mutationFn: async ({
      warningId,
      files,
    }: {
      warningId: string;
      files: File[];
    }) => {
      if (!serverId) {
        throw new Error("A server ID is required.");
      }

      if (files.length === 0) {
        throw new Error("Select at least one evidence image.");
      }

      const uploadedPaths: string[] = [];
      const registeredEvidence: { id: string; path: string }[] = [];

      try {
        for (const file of files) {
          if (
            !WARNING_EVIDENCE_MIME_TYPES.includes(
              file.type as (typeof WARNING_EVIDENCE_MIME_TYPES)[number],
            )
          ) {
            throw new Error(
              `${file.name}: only JPG, PNG, and WebP images are allowed.`,
            );
          }

          if (file.size <= 0 || file.size > WARNING_EVIDENCE_MAX_SIZE) {
            throw new Error(
              `${file.name}: image must be between 1 byte and 5 MB.`,
            );
          }

          const fileName = sanitizeEvidenceFileName(file.name);
          const storagePath = `${serverId}/${warningId}/${crypto.randomUUID()}-${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from(WARNING_EVIDENCE_BUCKET)
            .upload(storagePath, file, {
              contentType: file.type,
              upsert: false,
            });

          if (uploadError) throw uploadError;

          uploadedPaths.push(storagePath);

          const { data: evidenceId, error: registrationError } =
            await supabase.rpc("register_server_player_warning_evidence", {
              p_warning_id: warningId,
              p_storage_path: storagePath,
              p_file_name: fileName.slice(0, 255),
              p_mime_type: file.type,
              p_file_size: file.size,
            });

          if (registrationError) throw registrationError;

          if (typeof evidenceId !== "string" || !evidenceId) {
            throw new Error(
              "Evidence was uploaded, but its registration returned no ID.",
            );
          }

          registeredEvidence.push({
            id: evidenceId,
            path: storagePath,
          });
        }
      } catch (error) {
        const registeredPaths = new Set(
          registeredEvidence.map((item) => item.path),
        );

        // Unregistered uploads have no metadata, so they can be
        // deleted directly.
        const unregisteredPaths = uploadedPaths.filter(
          (path) => !registeredPaths.has(path),
        );

        if (unregisteredPaths.length > 0) {
          const { error: cleanupError } = await supabase.storage
            .from(WARNING_EVIDENCE_BUCKET)
            .remove([...new Set(unregisteredPaths)]);

          if (cleanupError) {
            console.error(
              "Unable to clean up unregistered warning evidence files:",
              cleanupError,
            );
          }
        }

        // Registered evidence must follow the same two-step removal
        // process as manually removed evidence.
        for (const item of registeredEvidence) {
          try {
            const { data: storagePath, error: pathError } = await supabase.rpc(
              "remove_server_player_warning_evidence",
              {
                p_evidence_id: item.id,
              },
            );

            if (pathError) throw pathError;

            if (typeof storagePath !== "string" || !storagePath) {
              throw new Error(
                "Unable to retrieve the registered evidence storage path.",
              );
            }

            const { error: storageError } = await supabase.storage
              .from(WARNING_EVIDENCE_BUCKET)
              .remove([storagePath]);

            if (storageError) throw storageError;

            const { error: finalizeError } = await supabase.rpc(
              "finalize_server_player_warning_evidence_removal",
              {
                p_evidence_id: item.id,
              },
            );

            if (finalizeError) throw finalizeError;
          } catch (cleanupError) {
            console.error(
              `Unable to clean up registered warning evidence ${item.id}:`,
              cleanupError,
            );
          }
        }

        // Preserve the original upload/registration error.
        throw error;
      }

      return uploadedPaths;
    },
    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Warning evidence uploaded successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to upload warning evidence.");
    },
  });

  const removeWarningEvidenceMutation = useMutation({
    mutationFn: async (evidenceId: string) => {
      // Get the storage path and verify permissions.
      const { data: storagePath, error: pathError } = await supabase.rpc(
        "remove_server_player_warning_evidence",
        {
          p_evidence_id: evidenceId,
        },
      );

      if (pathError) throw pathError;

      if (typeof storagePath !== "string" || !storagePath) {
        throw new Error(
          "Unable to retrieve the warning evidence storage path.",
        );
      }

      // Delete the actual Storage object first.
      const { error: storageError } = await supabase.storage
        .from(WARNING_EVIDENCE_BUCKET)
        .remove([storagePath]);

      if (storageError) {
        throw new Error(
          `Unable to delete the evidence file: ${storageError.message}`,
        );
      }

      // Only mark the metadata as removed after Storage succeeds.
      const { error: finalizeError } = await supabase.rpc(
        "finalize_server_player_warning_evidence_removal",
        {
          p_evidence_id: evidenceId,
        },
      );

      if (finalizeError) {
        throw new Error(
          `The file was deleted, but evidence removal could not be finalized: ${finalizeError.message}`,
        );
      }
    },

    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Warning evidence removed successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to remove warning evidence.");
    },
  });

  const dismissWarningMutation = useMutation({
    mutationFn: async (warningId: string) => {
      const { error } = await supabase.rpc("dismiss_server_player_warning", {
        p_warning_id: warningId,
      });

      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidateMembershipData();
      toast.success("Warning dismissed successfully.");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to dismiss warning.");
    },
  });

  const grantMembership = useCallback(
    (
      playerId: string,
      durationType: MembershipDurationType,
      durationValue?: number,
    ) =>
      grantMembershipMutation.mutateAsync({
        playerId,
        durationType,
        durationValue,
      }),
    [grantMembershipMutation.mutateAsync],
  );

  const expireMembership = useCallback(
    (playerId: string) => expireMembershipMutation.mutateAsync(playerId),
    [expireMembershipMutation.mutateAsync],
  );

  const grantGameAccess = useCallback(
    (playerId: string) => grantGameAccessMutation.mutateAsync(playerId),
    [grantGameAccessMutation.mutateAsync],
  );

  const revokeGameAccess = useCallback(
    (playerId: string) => revokeGameAccessMutation.mutateAsync(playerId),
    [revokeGameAccessMutation.mutateAsync],
  );

  const banPlayer = useCallback(
    (playerId: string) => banPlayerMutation.mutateAsync(playerId),
    [banPlayerMutation.mutateAsync],
  );

  const unbanPlayer = useCallback(
    (playerId: string) => unbanPlayerMutation.mutateAsync(playerId),
    [unbanPlayerMutation.mutateAsync],
  );

  const createWarning = useCallback(
    (
      playerId: string,
      reason: string,
      description: string,
      evidencePath?: string | null,
    ) =>
      createWarningMutation.mutateAsync({
        playerId,
        reason,
        description,
        evidencePath,
      }),
    [createWarningMutation.mutateAsync],
  );

  const uploadWarningEvidence = useCallback(
    (warningId: string, files: File[]) =>
      uploadWarningEvidenceMutation.mutateAsync({
        warningId,
        files,
      }),
    [uploadWarningEvidenceMutation.mutateAsync],
  );

  const removeWarningEvidence = useCallback(
    (evidenceId: string) =>
      removeWarningEvidenceMutation.mutateAsync(evidenceId),
    [removeWarningEvidenceMutation.mutateAsync],
  );

  const dismissWarning = useCallback(
    (warningId: string) => dismissWarningMutation.mutateAsync(warningId),
    [dismissWarningMutation.mutateAsync],
  );

  useEffect(() => {
    if (!serverId || !userId) return;

    const channel = supabase
      .channel(`membership-administration-${serverId}-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "players",
          filter: `server_id=eq.${serverId}`,
        },
        () => {
          void invalidateMembershipData();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_memberships",
          filter: `server_id=eq.${serverId}`,
        },
        () => {
          void invalidateMembershipData();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_subscription_periods",
          filter: `server_id=eq.${serverId}`,
        },
        () => {
          void invalidateMembershipData();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_player_warnings",
          filter: `server_id=eq.${serverId}`,
        },
        () => {
          void invalidateMembershipData();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        () => {
          void invalidateMembershipData();
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(
            "Membership administration subscription failed:",
            status,
          );
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [serverId, userId, invalidateMembershipData]);

  useEffect(() => {
    if (!serverId || !userId) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void invalidateMembershipData();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [serverId, userId, invalidateMembershipData]);

  return {
    server: query.data?.server ?? null,
    players: query.data?.players ?? [],
    subscriptions: query.data?.subscriptions ?? [],
    warnings: query.data?.warnings ?? [],
    loading: query.isLoading,
    error: query.error?.message ?? null,
    loadData: query.refetch,

    grantMembership,
    expireMembership,
    grantGameAccess,
    revokeGameAccess,
    banPlayer,
    unbanPlayer,
    createWarning,
    uploadWarningEvidence,
    removeWarningEvidence,
    dismissWarning,

    grantingMembership: grantMembershipMutation.isPending,
    expiringMembership: expireMembershipMutation.isPending,
    grantingGameAccess: grantGameAccessMutation.isPending,
    revokingGameAccess: revokeGameAccessMutation.isPending,
    banningPlayer: banPlayerMutation.isPending,
    unbanningPlayer: unbanPlayerMutation.isPending,
    creatingWarning: createWarningMutation.isPending,
    uploadingWarningEvidence: uploadWarningEvidenceMutation.isPending,
    removingWarningEvidence: removeWarningEvidenceMutation.isPending,
    dismissingWarning: dismissWarningMutation.isPending,
  };
}
