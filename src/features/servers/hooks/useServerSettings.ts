import { useEffect, useState } from "react";
import { supabase } from "../../../utils/supabase";

export type ServerSettingsRecord = {
  id: string;
  owner_user_id: string;
  name: string;
  description: string | null;
  monthly_fee: number;
  currency_code: string;
  payment_enabled: boolean;
};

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

export function useServerSettings(serverId: string | undefined) {
  const [server, setServer] = useState<ServerSettingsRecord | null>(null);
  const [serverName, setServerName] = useState("");
  const [serverDescription, setServerDescription] = useState("");
  const [monthlyFee, setMonthlyFee] = useState("0");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingGeneralSettings, setSavingGeneralSettings] = useState(false);
  const [savingPaymentEnabled, setSavingPaymentEnabled] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [generalSettingsError, setGeneralSettingsError] = useState("");
  const [generalSettingsSuccess, setGeneralSettingsSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadServer() {
      if (!serverId) {
        setError("Invalid server address.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const { data, error: queryError } = await supabase
          .from("servers")
          .select(
            "id, owner_user_id, name, description, monthly_fee, currency_code, payment_enabled",
          )
          .eq("id", serverId)
          .maybeSingle();

        if (queryError) throw queryError;

        if (!data) {
          throw new Error(
            "This server doesn't exist or you don't have permission to access it.",
          );
        }

        if (!cancelled) {
          const record = data as ServerSettingsRecord;

          setServer(record);
          setServerName(record.name);
          setServerDescription(record.description ?? "");
          setMonthlyFee(String(record.monthly_fee));
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
          setServer(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadServer();

    return () => {
      cancelled = true;
    };
  }, [serverId]);

  function updateServerName(value: string) {
    setServerName(value);
    setGeneralSettingsError("");
    setGeneralSettingsSuccess("");
  }

  function updateServerDescription(value: string) {
    setServerDescription(value);
    setGeneralSettingsError("");
    setGeneralSettingsSuccess("");
  }

  async function saveGeneralSettings(): Promise<void> {
    if (
      !server ||
      !serverId ||
      saving ||
      savingGeneralSettings ||
      savingPaymentEnabled
    ) {
      return;
    }

    const name = serverName.trim();
    const description = serverDescription.trim();

    if (name.length < 2 || name.length > 80) {
      setGeneralSettingsError(
        "Server name must be between 2 and 80 characters.",
      );
      setGeneralSettingsSuccess("");
      return;
    }

    if (description.length > 2000) {
      setGeneralSettingsError(
        "Server description must not exceed 2000 characters.",
      );
      setGeneralSettingsSuccess("");
      return;
    }

    setSavingGeneralSettings(true);
    setGeneralSettingsError("");
    setGeneralSettingsSuccess("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "update_server_details",
        {
          p_server_id: serverId,
          p_name: name,
          p_description: description || null,
        },
      );

      if (rpcError) throw rpcError;

      const savedDetails = data as {
        name: string;
        description: string | null;
      };

      setServer((current) =>
        current
          ? {
              ...current,
              name: savedDetails.name,
              description: savedDetails.description,
            }
          : current,
      );

      setServerName(savedDetails.name);
      setServerDescription(savedDetails.description ?? "");
      setGeneralSettingsSuccess("Server details updated successfully.");
    } catch (err) {
      setGeneralSettingsError(getErrorMessage(err));
    } finally {
      setSavingGeneralSettings(false);
    }
  }

  function updateMonthlyFee(value: string) {
    setMonthlyFee(value);
    setError("");
    setSuccess("");
  }

  async function saveMonthlyFee(): Promise<void> {
    if (!server || !serverId || saving || savingPaymentEnabled) return;

    const fee = Number(monthlyFee);

    if (
      monthlyFee.trim() === "" ||
      !Number.isFinite(fee) ||
      fee < 0 ||
      fee > 9999999999.99 ||
      !/^\d+(\.\d{1,2})?$/.test(monthlyFee.trim())
    ) {
      setError(
        "Enter a valid fee between 0 and 9,999,999,999.99 with at most two decimal places.",
      );
      setSuccess("");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "update_server_monthly_fee",
        {
          p_server_id: serverId,
          p_monthly_fee: fee,
        },
      );

      if (rpcError) throw rpcError;

      const savedFee = Number(data);

      setServer((current) =>
        current ? { ...current, monthly_fee: savedFee } : current,
      );
      setMonthlyFee(String(savedFee));
      setSuccess("Monthly membership fee updated successfully.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function updatePaymentEnabled(enabled: boolean): Promise<void> {
    if (!server || !serverId || saving || savingPaymentEnabled) return;

    setSavingPaymentEnabled(true);
    setError("");
    setSuccess("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "update_server_payment_enabled",
        {
          p_server_id: serverId,
          p_payment_enabled: enabled,
        },
      );

      if (rpcError) throw rpcError;

      setServer((current) =>
        current ? { ...current, payment_enabled: data } : current,
      );

      setSuccess(
        data
          ? "Player payments enabled successfully."
          : "Player payments disabled successfully.",
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingPaymentEnabled(false);
    }
  }

  return {
    server,
    serverName,
    serverDescription,
    monthlyFee,
    loading,
    saving,
    savingGeneralSettings,
    savingPaymentEnabled,
    error,
    success,
    generalSettingsError,
    generalSettingsSuccess,
    hasChanges: Number(monthlyFee) !== (server?.monthly_fee ?? 0),
    hasGeneralSettingsChanges:
      serverName.trim() !== (server?.name ?? "") ||
      serverDescription.trim() !== (server?.description ?? ""),
    updateServerName,
    updateServerDescription,
    saveGeneralSettings,
    updateMonthlyFee,
    saveMonthlyFee,
    updatePaymentEnabled,
  };
}
