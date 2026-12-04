import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "../../../utils/supabase";
import {
  getOfferPayload,
  validateOffer,
  type OfferFormValues,
  type ServerOffer,
} from "../utils/offerHelpers";

const OFFER_COLUMNS =
  "id, server_id, name, description, offer_type, price, pricing_model, pricing_input_type, unit_label, duration_type, duration_value, is_active, sort_order, created_at, updated_at";

function getErrorMessage(error: unknown): string {
  if (typeof error === "string" && error.trim()) {
    return error;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

function getValidationError(values: OfferFormValues): string | null {
  const errors = validateOffer(values);
  return Object.values(errors).find(Boolean) ?? null;
}

function sortOffers(offers: ServerOffer[]): ServerOffer[] {
  return [...offers].sort((a, b) => {
    if (a.sort_order !== b.sort_order) {
      return a.sort_order - b.sort_order;
    }

    return b.created_at.localeCompare(a.created_at);
  });
}

export function useOffers(serverId: string | undefined) {
  const queryClient = useQueryClient();

  const queryKey = useMemo(
    () => ["server-offers", serverId] as const,
    [serverId],
  );

  const currentServerIdRef = useRef(serverId);
  currentServerIdRef.current = serverId;

  const savingRef = useRef(false);
  const mutationIdRef = useRef(0);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const {
    data: offers = [],
    isPending,
    error: queryError,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ServerOffer[]> => {
      if (!serverId) {
        throw new Error("Invalid server address.");
      }

      const { data, error: fetchError } = await supabase
        .from("server_offers")
        .select(OFFER_COLUMNS)
        .eq("server_id", serverId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      return (data ?? []) as unknown as ServerOffer[];
    },
  });

  // Reset transient mutation state when switching workspaces.
  useEffect(() => {
    mutationIdRef.current += 1;
    savingRef.current = false;
    setSaving(false);
    setError("");
  }, [serverId]);

  // Keep offers synchronized across owner and member pages.
  useEffect(() => {
    if (!serverId) return;

    let active = true;

    const refreshSilently = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`server-offers-${serverId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_offers",
          filter: `server_id=eq.${serverId}`,
        },
        refreshSilently,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Offers realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, queryKey, serverId]);

  // Refresh quietly when the user returns to this browser tab.
  useEffect(() => {
    if (!serverId) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [queryClient, queryKey, serverId]);

  const beginMutation = useCallback(() => {
    if (savingRef.current) return null;

    savingRef.current = true;
    mutationIdRef.current += 1;

    const mutationId = mutationIdRef.current;

    setSaving(true);
    setError("");

    return mutationId;
  }, []);

  const finishMutation = useCallback((mutationId: number) => {
    if (mutationIdRef.current !== mutationId) return;

    savingRef.current = false;
    setSaving(false);
  }, []);

  const createOffer = useCallback(
    async (values: OfferFormValues): Promise<boolean> => {
      const targetServerId = serverId;

      if (!targetServerId) return false;

      const validationError = getValidationError(values);

      if (validationError) {
        setError(validationError);
        return false;
      }

      const mutationId = beginMutation();
      if (mutationId === null) return false;

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        if (!user) {
          throw new Error("You must be signed in to create an offer.");
        }

        const { data, error: insertError } = await supabase
          .from("server_offers")
          .insert({
            server_id: targetServerId,
            created_by: user.id,
            ...getOfferPayload(values),
          })
          .select(OFFER_COLUMNS)
          .single();

        if (insertError) throw insertError;

        queryClient.setQueryData<ServerOffer[]>(
          ["server-offers", targetServerId],
          (current = []) =>
            sortOffers([...current, data as unknown as ServerOffer]),
        );

        if (currentServerIdRef.current !== targetServerId) return false;

        toast.success("Offer created successfully.");
        return true;
      } catch (err) {
        if (currentServerIdRef.current === targetServerId) {
          toast.error(getErrorMessage(err));
        }

        return false;
      } finally {
        finishMutation(mutationId);
      }
    },
    [beginMutation, finishMutation, queryClient, serverId],
  );

  const updateOffer = useCallback(
    async (offerId: string, values: OfferFormValues): Promise<boolean> => {
      const targetServerId = serverId;

      if (!targetServerId || !offerId) return false;

      const validationError = getValidationError(values);

      if (validationError) {
        setError(validationError);
        return false;
      }

      const mutationId = beginMutation();
      if (mutationId === null) return false;

      try {
        const { data, error: updateError } = await supabase
          .from("server_offers")
          .update(getOfferPayload(values))
          .eq("id", offerId)
          .eq("server_id", targetServerId)
          .select(OFFER_COLUMNS)
          .single();

        if (updateError) throw updateError;

        queryClient.setQueryData<ServerOffer[]>(
          ["server-offers", targetServerId],
          (current = []) =>
            sortOffers(
              current.map((offer) =>
                offer.id === offerId ? (data as unknown as ServerOffer) : offer,
              ),
            ),
        );

        if (currentServerIdRef.current !== targetServerId) return false;

        toast.success("Offer updated successfully.");
        return true;
      } catch (err) {
        if (currentServerIdRef.current === targetServerId) {
          toast.error(getErrorMessage(err));
        }

        return false;
      } finally {
        finishMutation(mutationId);
      }
    },
    [beginMutation, finishMutation, queryClient, serverId],
  );

  const setOfferActive = useCallback(
    async (offerId: string, isActive: boolean): Promise<boolean> => {
      const targetServerId = serverId;

      if (!targetServerId || !offerId) return false;

      const mutationId = beginMutation();
      if (mutationId === null) return false;

      try {
        const { data, error: updateError } = await supabase
          .from("server_offers")
          .update({ is_active: isActive })
          .eq("id", offerId)
          .eq("server_id", targetServerId)
          .select(OFFER_COLUMNS)
          .single();

        if (updateError) throw updateError;

        queryClient.setQueryData<ServerOffer[]>(
          ["server-offers", targetServerId],
          (current = []) =>
            sortOffers(
              current.map((offer) =>
                offer.id === offerId ? (data as unknown as ServerOffer) : offer,
              ),
            ),
        );

        if (currentServerIdRef.current !== targetServerId) return false;

        toast.success(
          isActive ? "Offer activated successfully." : "Offer deactivated.",
        );

        return true;
      } catch (err) {
        if (currentServerIdRef.current === targetServerId) {
          toast.error(getErrorMessage(err));
        }

        return false;
      } finally {
        finishMutation(mutationId);
      }
    },
    [beginMutation, finishMutation, queryClient, serverId],
  );

  const clearMessages = useCallback(() => {
    setError("");
  }, []);

  return {
    offers,
    loading: Boolean(serverId && isPending),
    saving,
    error: error || (queryError ? getErrorMessage(queryError) : ""),
    createOffer,
    updateOffer,
    setOfferActive,
    clearMessages,
  };
}
