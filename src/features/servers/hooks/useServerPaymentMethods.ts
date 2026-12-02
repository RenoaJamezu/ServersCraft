import { useCallback, useEffect, useState } from "react";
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

export function useServerPaymentMethods(serverId: string | undefined) {
  const [methods, setMethods] = useState<ServerPaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadMethods = useCallback(async () => {
    if (!serverId) {
      setMethods([]);
      setError("Invalid server address.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: queryError } = await supabase
        .from("server_payment_methods")
        .select(PAYMENT_METHOD_COLUMNS)
        .eq("server_id", serverId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (queryError) throw queryError;

      setMethods((data ?? []) as ServerPaymentMethod[]);
    } catch (err) {
      setError(getErrorMessage(err));
      setMethods([]);
    } finally {
      setLoading(false);
    }
  }, [serverId]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!serverId) {
        setMethods([]);
        setError("Invalid server address.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const { data, error: queryError } = await supabase
          .from("server_payment_methods")
          .select(PAYMENT_METHOD_COLUMNS)
          .eq("server_id", serverId)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true });

        if (queryError) throw queryError;

        if (!cancelled) {
          setMethods((data ?? []) as ServerPaymentMethod[]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
          setMethods([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [serverId]);

  const addMethod = useCallback(
    async (input: ServerPaymentMethodInput): Promise<boolean> => {
      if (!serverId || saving) return false;

      setSaving(true);
      setError("");
      setSuccess("");

      try {
        const { data, error: insertError } = await supabase
          .from("server_payment_methods")
          .insert({
            server_id: serverId,
            ...normalizeInput(input),
            sort_order: methods.length,
          })
          .select(PAYMENT_METHOD_COLUMNS)
          .single();

        if (insertError) throw insertError;

        setMethods((current) => [...current, data as ServerPaymentMethod]);
        setSuccess("Payment method added successfully.");
        return true;
      } catch (err) {
        setError(getErrorMessage(err));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [serverId, saving, methods.length],
  );

  const updateMethod = useCallback(
    async (
      methodId: string,
      input: ServerPaymentMethodInput,
    ): Promise<boolean> => {
      if (!serverId || saving) return false;

      setSaving(true);
      setError("");
      setSuccess("");

      try {
        const { data, error: updateError } = await supabase
          .from("server_payment_methods")
          .update(normalizeInput(input))
          .eq("id", methodId)
          .eq("server_id", serverId)
          .select(PAYMENT_METHOD_COLUMNS)
          .single();

        if (updateError) throw updateError;

        setMethods((current) =>
          current.map((method) =>
            method.id === methodId ? (data as ServerPaymentMethod) : method,
          ),
        );

        setSuccess("Payment method updated successfully.");
        return true;
      } catch (err) {
        setError(getErrorMessage(err));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [serverId, saving],
  );

  const setMethodEnabled = useCallback(
    async (methodId: string, enabled: boolean): Promise<boolean> => {
      if (!serverId || saving) return false;

      setSaving(true);
      setError("");
      setSuccess("");

      try {
        const { data, error: updateError } = await supabase
          .from("server_payment_methods")
          .update({ is_enabled: enabled })
          .eq("id", methodId)
          .eq("server_id", serverId)
          .select(PAYMENT_METHOD_COLUMNS)
          .single();

        if (updateError) throw updateError;

        setMethods((current) =>
          current.map((method) =>
            method.id === methodId ? (data as ServerPaymentMethod) : method,
          ),
        );

        setSuccess(
          enabled ? "Payment method enabled." : "Payment method disabled.",
        );
        return true;
      } catch (err) {
        setError(getErrorMessage(err));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [serverId, saving],
  );

  const deleteMethod = useCallback(
    async (methodId: string): Promise<boolean> => {
      if (!serverId || saving) return false;

      setSaving(true);
      setError("");
      setSuccess("");

      try {
        const { error: deleteError } = await supabase
          .from("server_payment_methods")
          .delete()
          .eq("id", methodId)
          .eq("server_id", serverId);

        if (deleteError) throw deleteError;

        setMethods((current) =>
          current.filter((method) => method.id !== methodId),
        );

        setSuccess("Payment method deleted.");
        return true;
      } catch (err) {
        setError(getErrorMessage(err));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [serverId, saving],
  );

  return {
    methods,
    loading,
    saving,
    error,
    success,
    loadMethods,
    addMethod,
    updateMethod,
    setMethodEnabled,
    deleteMethod,
  };
}
