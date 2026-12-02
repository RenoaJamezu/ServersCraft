import { useCallback, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../../utils/supabase";
import { useAuth } from "../../../contexts/AuthContext";
import {
  getErrorMessage,
  isMembershipExpired,
  type PlayerRecord,
  type PlayerStats,
  type PlayerStatus,
  type ServerRecord,
  type StatusFilter,
} from "../utils/playerHelpers";

type PlayerPayload = {
  minecraft_username: string;
  discord_username: string | null;
  status: PlayerStatus;
  joined_at: string;
  notes: string | null;
};

type UsePlayersResult = {
  server: ServerRecord | null;
  players: PlayerRecord[];
  filteredPlayers: PlayerRecord[];
  stats: PlayerStats;
  loading: boolean;
  error: string;
  loadData: () => Promise<void>;
  savePlayer: (
    serverId: string,
    playerId: string | null,
    payload: PlayerPayload,
  ) => Promise<void>;
};

export function usePlayers(
  serverId: string | undefined,
  search: string,
  statusFilter: StatusFilter,
): UsePlayersResult {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const queryKey = ["players", user?.id, serverId] as const;

  const {
    data,
    error: queryError,
    isPending,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(user?.id && serverId),
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (!serverId) {
        throw new Error("Invalid server address.");
      }

      const [serverResult, playersResult] = await Promise.all([
        supabase
          .from("servers")
          .select("id, name")
          .eq("id", serverId)
          .maybeSingle(),
        supabase
          .from("players")
          .select(
            "id, server_id, minecraft_username, discord_username, status, joined_at, notes, created_at, updated_at, paid_through",
          )
          .eq("server_id", serverId)
          .order("joined_at", { ascending: false }),
      ]);

      if (serverResult.error) throw serverResult.error;
      if (playersResult.error) throw playersResult.error;

      if (!serverResult.data) {
        throw new Error(
          "This server doesn't exist or you don't have permission to access it.",
        );
      }

      return {
        server: serverResult.data as ServerRecord,
        players: (playersResult.data ?? []) as PlayerRecord[],
      };
    },
  });

  const server = data?.server ?? null;
  const players = data?.players ?? [];

  const loadData = useCallback(async () => {
    if (!user?.id || !serverId) return;

    await refetch();
  }, [refetch, serverId, user?.id]);

  // Subscribe to changes affecting this server's player list and details.
  useEffect(() => {
    if (!user?.id || !serverId) return;

    let active = true;

    const channel = supabase
      .channel(`players-page-${user.id}-${serverId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "players",
          filter: `server_id=eq.${serverId}`,
        },
        () => {
          if (active) {
            void queryClient.invalidateQueries({ queryKey });
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        () => {
          if (active) {
            void queryClient.invalidateQueries({ queryKey });
          }
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Players realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, serverId, user?.id]);

  // Refresh quietly when the user returns to the browser tab.
  useEffect(() => {
    if (!user?.id || !serverId) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [queryClient, serverId, user?.id]);

  const filteredPlayers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return players.filter((player) => {
      const matchesSearch =
        !normalizedSearch ||
        player.minecraft_username.toLowerCase().includes(normalizedSearch) ||
        (player.discord_username ?? "")
          .toLowerCase()
          .includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "expired"
          ? isMembershipExpired(player.paid_through)
          : player.status === statusFilter);

      return matchesSearch && matchesStatus;
    });
  }, [players, search, statusFilter]);

  const stats = useMemo<PlayerStats>(
    () => ({
      total: players.length,
      active: players.filter((player) => player.status === "active").length,
      inactive: players.filter((player) => player.status === "inactive").length,
      banned: players.filter((player) => player.status === "banned").length,
      expired: players.filter((player) =>
        isMembershipExpired(player.paid_through),
      ).length,
    }),
    [players],
  );

  const savePlayer = useCallback(
    async (
      targetServerId: string,
      playerId: string | null,
      payload: PlayerPayload,
    ) => {
      if (playerId) {
        const { error: updateError } = await supabase
          .from("players")
          .update(payload)
          .eq("id", playerId)
          .eq("server_id", targetServerId);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from("players").insert({
          server_id: targetServerId,
          ...payload,
        });

        if (insertError) throw insertError;
      }

      await loadData();
    },
    [loadData],
  );

  return {
    server,
    players,
    filteredPlayers,
    stats,
    loading: Boolean(serverId) && isPending,
    error: queryError
      ? getErrorMessage(queryError)
      : !serverId
        ? "Invalid server address."
        : "",
    loadData,
    savePlayer,
  };
}
