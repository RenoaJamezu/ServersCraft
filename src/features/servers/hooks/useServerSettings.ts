
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../../utils/supabase";

export type ServerSettingsRecord = {
  id: string;
  owner_user_id: string;
  name: string;
  slug: string;
  description: string | null;
  monthly_fee: number;
  currency_code: string;
  payment_enabled: boolean;
  is_public: boolean;
};

type ServerSettingsPermissions = {
  userId: string | null;
  isPlatformAdmin: boolean;
  canManage: boolean;
  staffPermissions: string[];
};

const SERVER_SETTINGS_COLUMNS =
  "id, owner_user_id, name, slug, description, monthly_fee, currency_code, payment_enabled, is_public";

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
  const queryClient = useQueryClient();
  const queryKey = ["server-settings", serverId] as const;
  const permissionsQueryKey = [
    "server-settings-permissions",
    serverId,
  ] as const;

  const currentServerIdRef = useRef(serverId);
  currentServerIdRef.current = serverId;

  const mutationLockRef = useRef<object | null>(null);

  const serverRef = useRef<ServerSettingsRecord | null>(null);
  const serverNameRef = useRef("");
  const serverDescriptionRef = useRef("");
  const monthlyFeeRef = useRef("0");

  const [serverName, setServerName] = useState("");
  const [serverDescription, setServerDescription] = useState("");
  const [monthlyFee, setMonthlyFee] = useState("0");

  const [saving, setSaving] = useState(false);
  const [savingGeneralSettings, setSavingGeneralSettings] = useState(false);
  const [savingPaymentEnabled, setSavingPaymentEnabled] = useState(false);
  const [savingVisibility, setSavingVisibility] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [generalSettingsError, setGeneralSettingsError] = useState("");
  const [generalSettingsSuccess, setGeneralSettingsSuccess] = useState("");
  const [paymentEnabledError, setPaymentEnabledError] = useState("");
  const [paymentEnabledSuccess, setPaymentEnabledSuccess] = useState("");
  const [visibilityError, setVisibilityError] = useState("");
  const [visibilitySuccess, setVisibilitySuccess] = useState("");

  const {
    data: server = null,
    isPending,
    error: queryError,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ServerSettingsRecord> => {
      if (!serverId) {
        throw new Error("Invalid server address.");
      }

      const { data, error: queryError } = await supabase
        .from("servers")
        .select(SERVER_SETTINGS_COLUMNS)
        .eq("id", serverId)
        .maybeSingle();

      if (queryError) throw queryError;

      if (!data) {
        throw new Error(
          "This server doesn't exist or you don't have permission to access it.",
        );
      }

      return data as ServerSettingsRecord;
    },
  });

  const {
    data: permissions,
    isPending: permissionsPending,
    error: permissionsError,
  } = useQuery({
    queryKey: permissionsQueryKey,
    enabled: Boolean(serverId && server),
    staleTime: 30_000,
    queryFn: async (): Promise<ServerSettingsPermissions> => {
      if (!serverId || !server) {
        throw new Error("Invalid server address.");
      }

      const [
        { data: userData, error: userError },
        { data: adminData, error: adminError },
        { data: manageData, error: manageError },
      ] = await Promise.all([
        supabase.auth.getUser(),
        supabase.rpc("is_platform_admin"),
        supabase.rpc("has_platform_permission", {
          p_permission: "servers.settings.manage",
        }),
      ]);

      if (userError) throw userError;
      if (adminError) throw adminError;
      if (manageError) throw manageError;

      const userId = userData.user?.id ?? null;
      const isOwner = userId === server.owner_user_id;

      let staffPermissions: string[] = [];

      // Owners already have full access and do not need the staff permissions RPC.
      if (!isOwner && userId) {
        const { data: staffData, error: staffError } = await supabase.rpc(
          "get_server_permissions",
          {
            p_server_id: serverId,
          },
        );

        if (staffError) throw staffError;

        staffPermissions = (
          (staffData ?? []) as { permission_key: string }[]
        ).map((permission) => permission.permission_key);
      }

      return {
        userId,
        isPlatformAdmin: adminData === true,
        canManage: manageData === true,
        staffPermissions,
      };
    },
  });

  const isOwner =
    Boolean(server && permissions?.userId) &&
    server?.owner_user_id === permissions?.userId;

  const isPlatformAdmin = permissions?.isPlatformAdmin === true;

  const canViewSettings =
    isOwner ||
    isPlatformAdmin ||
    permissions?.staffPermissions.includes("server.settings.view") === true ||
    permissions?.staffPermissions.includes("server.settings.manage") === true;

  const canManageSettings =
    isOwner ||
    (isPlatformAdmin && permissions?.canManage === true) ||
    permissions?.staffPermissions.includes("server.settings.manage") === true;

  function acquireMutation(targetServerId: string): object | null {
    if (
      !targetServerId ||
      currentServerIdRef.current !== targetServerId ||
      mutationLockRef.current
    ) {
      return null;
    }

    const lock = {};
    mutationLockRef.current = lock;

    return lock;
  }

  function releaseMutation(lock: object) {
    if (mutationLockRef.current === lock) {
      mutationLockRef.current = null;
    }
  }

  // Reset form state when switching workspaces.
  useEffect(() => {
    mutationLockRef.current = null;
    serverRef.current = null;
    serverNameRef.current = "";
    serverDescriptionRef.current = "";
    monthlyFeeRef.current = "0";

    setServerName("");
    setServerDescription("");
    setMonthlyFee("0");

    setError("");
    setSuccess("");
    setGeneralSettingsError("");
    setGeneralSettingsSuccess("");
    setPaymentEnabledError("");
    setPaymentEnabledSuccess("");
    setVisibilityError("");
    setVisibilitySuccess("");

    setSaving(false);
    setSavingGeneralSettings(false);
    setSavingPaymentEnabled(false);
    setSavingVisibility(false);
  }, [serverId]);

  // Synchronize fetched data without overwriting unsaved form edits.
  useEffect(() => {
    if (!server || server.id !== serverId) return;

    const previousServer = serverRef.current;
    const isDifferentServer = previousServer?.id !== server.id;

    serverRef.current = server;

    if (isDifferentServer || serverNameRef.current === previousServer?.name) {
      serverNameRef.current = server.name;
      setServerName(server.name);
    }

    if (
      isDifferentServer ||
      serverDescriptionRef.current === (previousServer?.description ?? "")
    ) {
      serverDescriptionRef.current = server.description ?? "";
      setServerDescription(server.description ?? "");
    }

    if (
      isDifferentServer ||
      Number(monthlyFeeRef.current) === previousServer?.monthly_fee
    ) {
      monthlyFeeRef.current = String(server.monthly_fee);
      setMonthlyFee(String(server.monthly_fee));
    }
  }, [server, serverId]);

  // Keep server settings synchronized across pages and accounts.
  useEffect(() => {
    if (!serverId) return;

    let active = true;

    const refreshSilently = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`server-settings-${serverId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        refreshSilently,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(
            "Server settings realtime subscription failed:",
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
        void queryClient.invalidateQueries({
          queryKey: permissionsQueryKey,
        });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [queryClient, serverId]);

  function updateServerName(value: string) {
    if (!canManageSettings) return;

    serverNameRef.current = value;
    setServerName(value);
    setGeneralSettingsError("");
    setGeneralSettingsSuccess("");
  }

  function updateServerDescription(value: string) {
    if (!canManageSettings) return;

    serverDescriptionRef.current = value;
    setServerDescription(value);
    setGeneralSettingsError("");
    setGeneralSettingsSuccess("");
  }

  async function saveGeneralSettings(): Promise<void> {
    if (!canManageSettings) return;

    const currentServer = serverRef.current;
    const targetServerId = serverId;

    if (!currentServer || !targetServerId) return;

    const name = serverNameRef.current.trim();
    const description = serverDescriptionRef.current.trim();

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

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    setSavingGeneralSettings(true);
    setGeneralSettingsError("");
    setGeneralSettingsSuccess("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "update_server_details",
        {
          p_server_id: targetServerId,
          p_name: name,
          p_description: description || null,
        },
      );

      if (rpcError) throw rpcError;

      if (currentServerIdRef.current !== targetServerId) return;

      const savedDetails = data as {
        name: string;
        description: string | null;
      };

      const updated = {
        ...currentServer,
        name: savedDetails.name,
        description: savedDetails.description,
      };

      serverRef.current = updated;
      serverNameRef.current = savedDetails.name;
      serverDescriptionRef.current = savedDetails.description ?? "";

      setServerName(savedDetails.name);
      setServerDescription(savedDetails.description ?? "");

      queryClient.setQueryData<ServerSettingsRecord>(
        ["server-settings", targetServerId],
        updated,
      );

      setGeneralSettingsSuccess("Server details updated successfully.");
    } catch (err) {
      if (currentServerIdRef.current === targetServerId) {
        setGeneralSettingsError(getErrorMessage(err));
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setSavingGeneralSettings(false);
      }
    }
  }

  function updateMonthlyFee(value: string) {
    if (!canManageSettings) return;

    monthlyFeeRef.current = value;
    setMonthlyFee(value);
    setError("");
    setSuccess("");
  }

  async function saveMonthlyFee(): Promise<void> {
    if (!canManageSettings) return;

    const currentServer = serverRef.current;
    const targetServerId = serverId;

    if (!currentServer || !targetServerId) return;

    const feeInput = monthlyFeeRef.current;
    const fee = Number(feeInput);

    if (
      feeInput.trim() === "" ||
      !Number.isFinite(fee) ||
      fee < 0 ||
      fee > 9999999999.99 ||
      !/^\d+(\.\d{1,2})?$/.test(feeInput.trim())
    ) {
      setError(
        "Enter a valid fee between 0 and 9,999,999,999.99 with at most two decimal places.",
      );
      setSuccess("");
      return;
    }

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "update_server_monthly_fee",
        {
          p_server_id: targetServerId,
          p_monthly_fee: fee,
        },
      );

      if (rpcError) throw rpcError;

      if (currentServerIdRef.current !== targetServerId) return;

      const savedFee = Number(data);
      const updated = { ...currentServer, monthly_fee: savedFee };

      serverRef.current = updated;
      monthlyFeeRef.current = String(savedFee);
      setMonthlyFee(String(savedFee));

      queryClient.setQueryData<ServerSettingsRecord>(
        ["server-settings", targetServerId],
        updated,
      );

      setSuccess("Monthly membership fee updated successfully.");
    } catch (err) {
      if (currentServerIdRef.current === targetServerId) {
        setError(getErrorMessage(err));
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setSaving(false);
      }
    }
  }

  async function updatePaymentEnabled(enabled: boolean): Promise<void> {
    if (!canManageSettings) return;

    const currentServer = serverRef.current;
    const targetServerId = serverId;

    if (!currentServer || !targetServerId) return;

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    setSavingPaymentEnabled(true);
    setPaymentEnabledError("");
    setPaymentEnabledSuccess("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "update_server_payment_enabled",
        {
          p_server_id: targetServerId,
          p_payment_enabled: enabled,
        },
      );

      if (rpcError) throw rpcError;

      if (currentServerIdRef.current !== targetServerId) return;

      const updated = { ...currentServer, payment_enabled: data };

      serverRef.current = updated;

      queryClient.setQueryData<ServerSettingsRecord>(
        ["server-settings", targetServerId],
        updated,
      );

      setPaymentEnabledSuccess(
        data
          ? "Player payments enabled successfully."
          : "Player payments disabled successfully.",
      );
    } catch (err) {
      if (currentServerIdRef.current === targetServerId) {
        setPaymentEnabledError(getErrorMessage(err));
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setSavingPaymentEnabled(false);
      }
    }
  }

  async function updateServerVisibility(isPublic: boolean): Promise<void> {
    if (!canManageSettings) return;

    const currentServer = serverRef.current;
    const targetServerId = serverId;

    if (!currentServer || !targetServerId) return;

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    setSavingVisibility(true);
    setVisibilityError("");
    setVisibilitySuccess("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "update_server_visibility",
        {
          p_server_id: targetServerId,
          p_is_public: isPublic,
        },
      );

      if (rpcError) throw rpcError;

      if (currentServerIdRef.current !== targetServerId) return;

      const updated = { ...currentServer, is_public: data };

      serverRef.current = updated;

      queryClient.setQueryData<ServerSettingsRecord>(
        ["server-settings", targetServerId],
        updated,
      );

      setVisibilitySuccess(
        data
          ? "Server is now visible in Discover."
          : "Server is now hidden from Discover.",
      );
    } catch (err) {
      if (currentServerIdRef.current === targetServerId) {
        setVisibilityError(getErrorMessage(err));
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setSavingVisibility(false);
      }
    }
  }

  return {
    server,
    serverName,
    serverDescription,
    monthlyFee,
    loading: Boolean(
      serverId && (isPending || (server && permissionsPending)),
    ),
    saving,
    savingGeneralSettings,
    savingPaymentEnabled,
    savingVisibility,
    error:
      error ||
      (queryError ? getErrorMessage(queryError) : "") ||
      (permissionsError ? getErrorMessage(permissionsError) : ""),
    success,
    generalSettingsError,
    generalSettingsSuccess,
    paymentEnabledError,
    paymentEnabledSuccess,
    visibilityError,
    visibilitySuccess,
    isOwner,
    isPlatformAdmin,
    canViewSettings,
    canManageSettings,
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
    updateServerVisibility,
  };
}
