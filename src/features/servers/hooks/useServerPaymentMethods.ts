
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../../utils/supabase";

export type ServerPaymentMethod = {
  id: string;
  server_id: string;
  name: string;
  account_name: string | null;
  account_number: string | null;
  payment_link: string | null;
  instructions: string | null;
  is_enabled: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ServerPaymentMethodInput = {
  name: string;
  account_name: string;
  account_number: string;
  payment_link: string;
  instructions: string;
};

const PAYMENT_METHOD_COLUMNS =
  "id, server_id, name, account_name, account_number, payment_link, instructions, is_enabled, sort_order, created_at, updated_at";

function getErrorMessage(error: unknown): string {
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

function normalizeInput(input: ServerPaymentMethodInput) {
  return {
    name: input.name.trim(),
    account_name: input.account_name.trim() || null,
    account_number: input.account_number.trim() || null,
    payment_link: input.payment_link.trim() || null,
    instructions: input.instructions.trim() || null,
  };
}

export function useServerPaymentMethods(
  serverId: string | undefined,
  canManage = false,
) {
  const queryClient = useQueryClient();
  const queryKey = ["server-payment-methods", serverId] as const;

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const mutationLockRef = useRef<object | null>(null);
  const serverIdRef = useRef(serverId);
  serverIdRef.current = serverId;

  const {
    data: methods = [],
    isPending,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ServerPaymentMethod[]> => {
      if (!serverId) {
        throw new Error("Invalid server address.");
      }

      const { data, error: queryError } = await supabase
        .from("server_payment_methods")
        .select(PAYMENT_METHOD_COLUMNS)
        .eq("server_id", serverId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (queryError) throw queryError;

      return (data ?? []) as ServerPaymentMethod[];
    },
  });

  useEffect(() => {
    mutationLockRef.current = null;
    setError("");
    setSuccess("");
    setSaving(false);
  }, [serverId]);

  const acquireMutation = useCallback((targetServerId: string) => {
    if (
      !targetServerId ||
      serverIdRef.current !== targetServerId ||
      mutationLockRef.current
    ) {
      return null;
    }

    const lock = {};
    mutationLockRef.current = lock;

    setSaving(true);
    setError("");
    setSuccess("");

    return lock;
  }, []);

  const releaseMutation = useCallback((lock: object) => {
    if (mutationLockRef.current !== lock) return;

    mutationLockRef.current = null;
    setSaving(false);
  }, []);

  const isCurrentServer = useCallback((targetServerId: string) => {
    return serverIdRef.current === targetServerId;
  }, []);

  const loadMethods = useCallback(async () => {
    await refetch();
  }, [refetch]);

  // Keep payment method changes synchronized across owner and member pages.
  useEffect(() => {
    if (!serverId) return;

    let active = true;

    const refreshSilently = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`server-payment-methods-${serverId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_payment_methods",
          filter: `server_id=eq.${serverId}`,
        },
        refreshSilently,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(
            "Payment methods realtime subscription failed:",
            status,
          );
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, serverId]);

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
  }, [queryClient, serverId]);

  const addMethod = useCallback(
    async (input: ServerPaymentMethodInput): Promise<boolean> => {
      if (!canManage || !serverId) return false;

      const lock = acquireMutation(serverId);
      if (!lock) return false;

      try {
        const nextSortOrder =
          methods.reduce(
            (highest, method) => Math.max(highest, method.sort_order),
            -1,
          ) + 1;

        const { data, error: insertError } = await supabase
          .from("server_payment_methods")
          .insert({
            server_id: serverId,
            ...normalizeInput(input),
            sort_order: nextSortOrder,
          })
          .select(PAYMENT_METHOD_COLUMNS)
          .single();

        if (insertError) throw insertError;

        queryClient.setQueryData<ServerPaymentMethod[]>(
          queryKey,
          (current = []) => [...current, data as ServerPaymentMethod].sort(
            (a, b) =>
              a.sort_order - b.sort_order ||
              a.created_at.localeCompare(b.created_at),
          ),
        );

        if (isCurrentServer(serverId)) {
          setSuccess("Payment method added successfully.");
        }

        return true;
      } catch (err) {
        if (isCurrentServer(serverId)) {
          setError(getErrorMessage(err));
        }

        return false;
      } finally {
        releaseMutation(lock);
      }
    },
    [
      canManage,
      serverId,
      methods,
      queryClient,
      acquireMutation,
      isCurrentServer,
      releaseMutation,
    ],
  );

  const updateMethod = useCallback(
    async (
      methodId: string,
      input: ServerPaymentMethodInput,
    ): Promise<boolean> => {
      if (!canManage || !serverId) return false;

      const lock = acquireMutation(serverId);
      if (!lock) return false;

      try {
        const { data, error: updateError } = await supabase
          .from("server_payment_methods")
          .update(normalizeInput(input))
          .eq("id", methodId)
          .eq("server_id", serverId)
          .select(PAYMENT_METHOD_COLUMNS)
          .single();

        if (updateError) throw updateError;

        queryClient.setQueryData<ServerPaymentMethod[]>(
          queryKey,
          (current = []) =>
            current.map((method) =>
              method.id === methodId ? (data as ServerPaymentMethod) : method,
            ),
        );

        if (isCurrentServer(serverId)) {
          setSuccess("Payment method updated successfully.");
        }

        return true;
      } catch (err) {
        if (isCurrentServer(serverId)) {
          setError(getErrorMessage(err));
        }

        return false;
      } finally {
        releaseMutation(lock);
      }
    },
    [
      canManage,
      serverId,
      queryClient,
      acquireMutation,
      isCurrentServer,
      releaseMutation,
    ],
  );

  const setMethodEnabled = useCallback(
    async (methodId: string, enabled: boolean): Promise<boolean> => {
      if (!canManage || !serverId) return false;

      const lock = acquireMutation(serverId);
      if (!lock) return false;

      try {
        const { data, error: updateError } = await supabase
          .from("server_payment_methods")
          .update({ is_enabled: enabled })
          .eq("id", methodId)
          .eq("server_id", serverId)
          .select(PAYMENT_METHOD_COLUMNS)
          .single();

        if (updateError) throw updateError;

        queryClient.setQueryData<ServerPaymentMethod[]>(
          queryKey,
          (current = []) =>
            current.map((method) =>
              method.id === methodId ? (data as ServerPaymentMethod) : method,
            ),
        );

        if (isCurrentServer(serverId)) {
          setSuccess(
            enabled ? "Payment method enabled." : "Payment method disabled.",
          );
        }

        return true;
      } catch (err) {
        if (isCurrentServer(serverId)) {
          setError(getErrorMessage(err));
        }

        return false;
      } finally {
        releaseMutation(lock);
      }
    },
    [
      canManage,
      serverId,
      queryClient,
      acquireMutation,
      isCurrentServer,
      releaseMutation,
    ],
  );

  const deleteMethod = useCallback(
    async (methodId: string): Promise<boolean> => {
      if (!canManage || !serverId) return false;

      const lock = acquireMutation(serverId);
      if (!lock) return false;

      try {
        const { count, error: deleteError } = await supabase
          .from("server_payment_methods")
          .delete({ count: "exact" })
          .eq("id", methodId)
          .eq("server_id", serverId);

        if (deleteError) throw deleteError;

        if (count === 0) {
          throw new Error(
            "Payment method was not found or could not be deleted.",
          );
        }

        queryClient.setQueryData<ServerPaymentMethod[]>(
          queryKey,
          (current = []) => current.filter((method) => method.id !== methodId),
        );

        if (isCurrentServer(serverId)) {
          setSuccess("Payment method deleted.");
        }

        return true;
      } catch (err) {
        if (isCurrentServer(serverId)) {
          setError(getErrorMessage(err));
        }

        return false;
      } finally {
        releaseMutation(lock);
      }
    },
    [
      canManage,
      serverId,
      queryClient,
      acquireMutation,
      isCurrentServer,
      releaseMutation,
    ],
  );

  return {
    methods,
    loading: Boolean(serverId && isPending),
    saving,
    error: error || (queryError ? getErrorMessage(queryError) : ""),
    success,
    loadMethods,
    addMethod,
    updateMethod,
    setMethodEnabled,
    deleteMethod,
  };
}
