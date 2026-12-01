import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../../utils/supabase";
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
  const [server, setServer] = useState<ServerRecord | null>(null);
  const [players, setPlayers] = useState<PlayerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const requestIdRef = useRef(0);

  const loadData = useCallback(async () => {
    if (!serverId) {
      setServer(null);
      setPlayers([]);
      setError("Invalid server address.");
      setLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError("");

    try {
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

      if (requestId !== requestIdRef.current) return;

      if (serverResult.error) throw serverResult.error;
      if (playersResult.error) throw playersResult.error;

      if (!serverResult.data) {
        throw new Error(
          "This server doesn't exist or you don't have permission to access it.",
        );
      }

      setServer(serverResult.data as ServerRecord);
      setPlayers((playersResult.data ?? []) as PlayerRecord[]);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      console.error("Unable to load players:", err);
      setError(getErrorMessage(err));
      setServer(null);
      setPlayers([]);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [serverId]);

  useEffect(() => {
    void loadData();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadData]);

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
    loading,
    error,
    loadData,
    savePlayer,
  };
}
