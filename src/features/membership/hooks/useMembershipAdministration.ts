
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

export type MembershipAdministrationWarning = {
  warning_id: string;
  server_id: string;
  player_id: string | null;
  player_id_snapshot: string;
  player_minecraft_username: string | null;
  reason: string;
  description: string;
  evidence_path: string | null;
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

const getQueryKey = (
  serverId?: string,
  userId?: string,
  canViewWarnings = false,
) => ["membership-administration", serverId, userId, canViewWarnings];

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

      const [
        serverResult,
        playersResult,
        subscriptionsResult,
      ] = await Promise.all([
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

        warnings = (data ?? []) as MembershipAdministrationWarning[];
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

  const dismissWarningMutation = useMutation({
    mutationFn: async (warningId: string) => {
      const { error } = await supabase.rpc(
        "dismiss_server_player_warning",
        {
          p_warning_id: warningId,
        },
      );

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
    dismissWarning,

    grantingMembership: grantMembershipMutation.isPending,
    expiringMembership: expireMembershipMutation.isPending,
    grantingGameAccess: grantGameAccessMutation.isPending,
    revokingGameAccess: revokeGameAccessMutation.isPending,
    banningPlayer: banPlayerMutation.isPending,
    unbanningPlayer: unbanPlayerMutation.isPending,
    creatingWarning: createWarningMutation.isPending,
    dismissingWarning: dismissWarningMutation.isPending,
  };
}
