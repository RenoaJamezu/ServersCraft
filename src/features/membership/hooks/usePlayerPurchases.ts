import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";

export type PlayerPurchase = {
  id: string;
  server_id: string;
  player_id: string;
  created_at: string;
  payment: {
    amount: number;
    payment_method: string;
    status: "pending" | "approved" | "rejected";
    created_at: string;
    offer_name_snapshot: string | null;
    offer_type_snapshot: string | null;
    offer_description_snapshot: string | null;
  };
};

type PlayerPurchasesData = {
  playerId: string | null;
  purchases: PlayerPurchase[];
};

export function usePlayerPurchases(serverId: string | undefined) {
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();

  const queryKey = useMemo(
    () => ["player-purchases", userId, serverId] as const,
    [userId, serverId],
  );

  const {
    data,
    isPending,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId && userId),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<PlayerPurchasesData> => {
      if (!serverId || !userId) {
        throw new Error("Unable to identify your account or server.");
      }

      const { data: playerData, error: playerError } = await supabase
        .from("players")
        .select("id")
        .eq("server_id", serverId)
        .eq("user_id", userId)
        .maybeSingle();

      if (playerError) throw playerError;

      if (!playerData) {
        return {
          playerId: null,
          purchases: [],
        };
      }

      const { data: paymentData, error: paymentError } = await supabase
        .from("server_payments")
        .select(
          "id, server_id, player_id, amount, payment_method, status, created_at, offer_name_snapshot, offer_type_snapshot, offer_description_snapshot",
        )
        .eq("server_id", serverId)
        .eq("player_id", playerData.id)
        .in("offer_type_snapshot", ["perk", "product"])
        .order("created_at", { ascending: false });

      if (paymentError) throw paymentError;

      return {
        playerId: playerData.id,
        purchases: (paymentData ?? []).map((payment) => ({
          id: payment.id,
          server_id: payment.server_id,
          player_id: payment.player_id,
          created_at: payment.created_at,
          payment: {
            amount: Number(payment.amount),
            payment_method: payment.payment_method,
            status: payment.status as "pending" | "approved" | "rejected",
            created_at: payment.created_at,
            offer_name_snapshot: payment.offer_name_snapshot,
            offer_type_snapshot: payment.offer_type_snapshot,
            offer_description_snapshot: payment.offer_description_snapshot,
          },
        })),
      };
    },
  });

  const playerId = data?.playerId ?? null;

  useEffect(() => {
    if (!serverId || !userId || !playerId) return;

    let active = true;

    const invalidatePurchases = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`player-purchases-${serverId}-${userId}-${playerId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_payments",
          filter: `player_id=eq.${playerId}`,
        },
        invalidatePurchases,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(
            "Player purchases realtime subscription failed:",
            status,
          );
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [serverId, userId, playerId, queryClient, queryKey]);

  useEffect(() => {
    if (!serverId || !userId) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [serverId, userId, queryClient, queryKey]);

  return {
    purchases: data?.purchases ?? [],
    loading: Boolean(serverId && userId && isPending),
    error: queryError
      ? queryError instanceof Error
        ? queryError.message
        : "Unable to load your purchases."
      : "",
    refetch,
  };
}
