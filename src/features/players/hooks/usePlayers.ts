
import { useCallback, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import {
  getErrorMessage,
  type PlayerRecord,
  type ServerRecord,
} from "../utils/playerHelpers";

type PlayerPayload = {
  minecraft_username: string;
  discord_username: string | null;
  joined_at: string;
  notes: string | null;
};

type ServerPermission = {
  permission_key: string;
};

type PlayersQueryData = {
  server: ServerRecord;
  players: PlayerRecord[];
  permissions: string[];
  isOwner: boolean;
};

type UsePlayersResult = {
  server: ServerRecord | null;
  players: PlayerRecord[];
  filteredPlayers: PlayerRecord[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  loading: boolean;
  error: string;
  loadData: () => Promise<void>;
  savePlayer: (
    serverId: string,
    playerId: string | null,
    payload: PlayerPayload,
  ) => Promise<void>;
  deletePlayer: (serverId: string, playerId: string) => Promise<void>;
};

export function usePlayers(
  serverId: string | undefined,
  search: string,
): UsePlayersResult {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const queryKey = useMemo(
    () => ["players", user?.id, serverId] as const,
    [user?.id, serverId],
  );

  const {
    data,
    error: queryError,
    isPending,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(user?.id && serverId),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<PlayersQueryData> => {
      if (!serverId || !user?.id) {
        throw new Error("Invalid server address.");
      }

      const [serverResult, playersResult] = await Promise.all([
        supabase
          .from("servers")
          .select("id, name, owner_user_id")
          .eq("id", serverId)
          .maybeSingle(),
        supabase
          .from("players")
          .select(
            "id, server_id, minecraft_username, discord_username, status, joined_at, notes, created_at, updated_at",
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

      const isOwner = serverResult.data.owner_user_id === user.id;
      let permissions: string[] = [];

      if (!isOwner) {
        const { data: permissionData, error: permissionError } =
          await supabase.rpc("get_server_permissions", {
            p_server_id: serverId,
          });

        if (permissionError) throw permissionError;

        permissions = ((permissionData ?? []) as ServerPermission[]).map(
          (permission) => permission.permission_key,
        );
      }

      return {
        server: {
          id: serverResult.data.id,
          name: serverResult.data.name,
        } as ServerRecord,
        players: (playersResult.data ?? []) as PlayerRecord[],
        permissions,
        isOwner,
      };
    },
  });

  const server = data?.server ?? null;
  const players = data?.players ?? [];
  const permissions = data?.permissions ?? [];

  const canCreate = Boolean(
    data?.isOwner || permissions.includes("players.create"),
  );

  const canUpdate = Boolean(
    data?.isOwner || permissions.includes("players.update"),
  );

  const canDelete = Boolean(
    data?.isOwner || permissions.includes("players.delete"),
  );

  const loadData = useCallback(async () => {
    if (!user?.id || !serverId) return;

    await refetch();
  }, [refetch, serverId, user?.id]);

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
  }, [queryClient, queryKey, serverId, user?.id]);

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
  }, [queryClient, queryKey, serverId, user?.id]);

  const filteredPlayers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) return players;

    return players.filter(
      (player) =>
        player.minecraft_username.toLowerCase().includes(normalizedSearch) ||
        (player.discord_username ?? "")
          .toLowerCase()
          .includes(normalizedSearch),
    );
  }, [players, search]);

  const savePlayer = useCallback(
    async (
      targetServerId: string,
      playerId: string | null,
      payload: PlayerPayload,
    ) => {
      if (!serverId || targetServerId !== serverId) {
        throw new Error("Cannot save a player for a different server.");
      }

      if (!user?.id) {
        throw new Error("You must be signed in to manage players.");
      }

      if (playerId && !canUpdate) {
        throw new Error("You don't have permission to update players.");
      }

      if (!playerId && !canCreate) {
        throw new Error("You don't have permission to add players.");
      }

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
          status: "active",
          ...payload,
        });

        if (insertError) throw insertError;
      }

      await loadData();
    },
    [canCreate, canUpdate, loadData, serverId, user?.id],
  );

  const deletePlayer = useCallback(
    async (targetServerId: string, playerId: string) => {
      if (!serverId || targetServerId !== serverId) {
        throw new Error("Cannot delete a player from a different server.");
      }

      if (!user?.id) {
        throw new Error("You must be signed in to manage players.");
      }

      if (!canDelete) {
        throw new Error("You don't have permission to delete players.");
      }

      if (!playerId) {
        throw new Error("A valid player is required.");
      }

      const { data: deleted, error: deleteError } = await supabase.rpc(
        "delete_server_player",
        {
          p_server_id: targetServerId,
          p_player_id: playerId,
        },
      );

      if (deleteError) throw deleteError;

      if (deleted !== true) {
        throw new Error("The player could not be deleted.");
      }

      queryClient.setQueryData<PlayersQueryData>(queryKey, (current) => {
        if (!current) return current;

        return {
          ...current,
          players: current.players.filter((player) => player.id !== playerId),
        };
      });

      await queryClient.invalidateQueries({ queryKey });
    },
    [canDelete, queryClient, queryKey, serverId, user?.id],
  );

  return {
    server,
    players,
    filteredPlayers,
    canCreate,
    canUpdate,
    canDelete,
    loading: Boolean(serverId && user?.id) && isPending,
    error: queryError
      ? getErrorMessage(queryError)
      : !serverId
        ? "Invalid server address."
        : "",
    loadData,
    savePlayer,
    deletePlayer,
  };
}
