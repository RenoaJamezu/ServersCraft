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
  image_url: string | null;
  logo_url: string | null;
};

export type ServerContactPlatform =
  | "discord"
  | "facebook"
  | "instagram"
  | "youtube"
  | "tiktok"
  | "website"
  | "other"
  | "custom";

export type ServerContactLink = {
  id: string;
  server_id: string;
  label: string;
  url: string;
  platform: ServerContactPlatform;
  display_order: number;
  created_at: string;
};

type ServerSettingsPermissions = {
  userId: string | null;
  isPlatformAdmin: boolean;
  canManage: boolean;
  staffPermissions: string[];
};

type ContactLinkInput = {
  label: string;
  url: string;
  platform: ServerContactPlatform;
};

const SERVER_SETTINGS_COLUMNS =
  "id, owner_user_id, name, slug, description, monthly_fee, currency_code, payment_enabled, is_public, image_url, logo_url";

const CONTACT_LINK_COLUMNS =
  "id, server_id, label, url, platform, display_order, created_at";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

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

function getStoragePathFromPublicUrl(
  url: string | null,
  serverId: string,
  folder: "banners" | "logos",
): string | null {
  if (!url) return null;

  try {
    const pathname = new URL(url).pathname;
    const marker = "/storage/v1/object/public/server-images/";

    const markerIndex = pathname.indexOf(marker);

    if (markerIndex === -1) return null;

    const path = decodeURIComponent(
      pathname.slice(markerIndex + marker.length),
    );

    if (!path.startsWith(`${serverId}/${folder}/`)) {
      return null;
    }

    return path;
  } catch {
    return null;
  }
}

function validateImage(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Choose a JPEG, PNG, or WebP image.";
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return "Image size must not exceed 5 MB.";
  }

  if (file.size === 0) {
    return "The selected image is empty.";
  }

  return null;
}

function validateContactLink(input: ContactLinkInput): string | null {
  const label = input.label.trim();
  const url = input.url.trim();

  if (!label || label.length > 60) {
    return "Link label must be between 1 and 60 characters.";
  }

  if (url.length < 8 || url.length > 2048) {
    return "Enter a valid URL.";
  }

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "Only HTTP and HTTPS links are allowed.";
    }

    if (!parsed.hostname.includes(".")) {
      return "Enter a valid URL.";
    }
  } catch {
    return "Enter a valid URL beginning with https:// or http://.";
  }

  return null;
}

export function useServerSettings(serverId: string | undefined) {
  const queryClient = useQueryClient();

  const queryKey = ["server-settings", serverId] as const;
  const permissionsQueryKey = [
    "server-settings-permissions",
    serverId,
  ] as const;
  const contactLinksQueryKey = ["server-contact-links", serverId] as const;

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

  const [savingBanner, setSavingBanner] = useState(false);
  const [savingLogo, setSavingLogo] = useState(false);
  const savingBranding = savingBanner || savingLogo;

  const [savingContactLinks, setSavingContactLinks] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [generalSettingsError, setGeneralSettingsError] = useState("");
  const [generalSettingsSuccess, setGeneralSettingsSuccess] = useState("");
  const [paymentEnabledError, setPaymentEnabledError] = useState("");
  const [paymentEnabledSuccess, setPaymentEnabledSuccess] = useState("");
  const [visibilityError, setVisibilityError] = useState("");
  const [visibilitySuccess, setVisibilitySuccess] = useState("");
  const [brandingError, setBrandingError] = useState("");
  const [brandingSuccess, setBrandingSuccess] = useState("");
  const [contactLinksError, setContactLinksError] = useState("");
  const [contactLinksSuccess, setContactLinksSuccess] = useState("");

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

  const {
    data: contactLinks = [],
    isPending: contactLinksPending,
    error: contactLinksQueryError,
  } = useQuery({
    queryKey: contactLinksQueryKey,
    enabled: Boolean(serverId && server),
    queryFn: async (): Promise<ServerContactLink[]> => {
      if (!serverId) {
        throw new Error("Invalid server address.");
      }

      const { data, error: linksError } = await supabase
        .from("server_contact_links")
        .select(CONTACT_LINK_COLUMNS)
        .eq("server_id", serverId)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (linksError) throw linksError;

      return (data ?? []) as ServerContactLink[];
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

  function updateServerCache(
    targetServerId: string,
    updated: ServerSettingsRecord,
  ) {
    serverRef.current = updated;

    queryClient.setQueryData<ServerSettingsRecord>(
      ["server-settings", targetServerId],
      updated,
    );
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
    setBrandingError("");
    setBrandingSuccess("");
    setContactLinksError("");
    setContactLinksSuccess("");

    setSaving(false);
    setSavingGeneralSettings(false);
    setSavingPaymentEnabled(false);
    setSavingVisibility(false);
    setSavingBanner(false);
    setSavingLogo(false);
    setSavingContactLinks(false);
  }, [serverId]);

  // Synchronize fetched data without overwriting unsaved form edits.
  useEffect(() => {
    if (!server || server.id !== serverId) return;

    const previousServer = serverRef.current;
    const isDifferentServer = previousServer?.id !== server.id;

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

    serverRef.current = server;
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
        void queryClient.invalidateQueries({
          queryKey: contactLinksQueryKey,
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

      updateServerCache(targetServerId, updated);

      serverNameRef.current = savedDetails.name;
      serverDescriptionRef.current = savedDetails.description ?? "";

      setServerName(savedDetails.name);
      setServerDescription(savedDetails.description ?? "");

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

      updateServerCache(targetServerId, updated);

      monthlyFeeRef.current = String(savedFee);
      setMonthlyFee(String(savedFee));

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

      updateServerCache(targetServerId, updated);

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

      updateServerCache(targetServerId, updated);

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

  async function saveBrandingImage(
    kind: "banner" | "logo",
    file: File,
  ): Promise<void> {
    if (!isOwner) {
      setBrandingError("Only the server owner can manage server images.");
      return;
    }

    const targetServerId = serverId;
    const currentServer = serverRef.current;

    if (!targetServerId || !currentServer) return;

    const validationError = validateImage(file);

    if (validationError) {
      setBrandingError(validationError);
      setBrandingSuccess("");
      return;
    }

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    const setKindSaving = kind === "banner" ? setSavingBanner : setSavingLogo;

    setKindSaving(true);
    setBrandingError("");
    setBrandingSuccess("");

    const folder = kind === "banner" ? "banners" : "logos";
    const column = kind === "banner" ? "image_url" : "logo_url";
    const previousUrl = currentServer[column];

    const extension =
      file.type === "image/jpeg"
        ? "jpg"
        : file.type === "image/png"
          ? "png"
          : "webp";

    const path = `${targetServerId}/${folder}/${crypto.randomUUID()}.${extension}`;

    let uploadedPath: string | null = null;

    try {
      const { error: uploadError } = await supabase.storage
        .from("server-images")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
          cacheControl: "3600",
        });

      if (uploadError) throw uploadError;

      uploadedPath = path;

      const {
        data: { publicUrl },
      } = supabase.storage.from("server-images").getPublicUrl(path);

      const nextImageUrl =
        kind === "banner" ? publicUrl : currentServer.image_url;
      const nextLogoUrl = kind === "logo" ? publicUrl : currentServer.logo_url;

      const { data, error: rpcError } = await supabase.rpc(
        "update_server_branding",
        {
          p_server_id: targetServerId,
          p_image_url: nextImageUrl,
          p_logo_url: nextLogoUrl,
        },
      );

      if (rpcError) throw rpcError;

      if (currentServerIdRef.current !== targetServerId) return;

      const saved = data as {
        image_url: string | null;
        logo_url: string | null;
      };

      const updated = {
        ...currentServer,
        image_url: saved.image_url,
        logo_url: saved.logo_url,
      };

      updateServerCache(targetServerId, updated);

      // Delete the previous object only after the database update succeeds.
      const oldPath = getStoragePathFromPublicUrl(
        previousUrl,
        targetServerId,
        folder,
      );

      if (oldPath && oldPath !== uploadedPath) {
        const { error: removeError } = await supabase.storage
          .from("server-images")
          .remove([oldPath]);

        if (removeError) {
          console.error("Previous server image cleanup failed:", removeError);
        }
      }

      setBrandingSuccess(
        `${kind === "banner" ? "Banner" : "Logo"} updated successfully.`,
      );
    } catch (err) {
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from("server-images")
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("Failed to clean up uploaded image:", cleanupError);
        }
      }

      if (currentServerIdRef.current === targetServerId) {
        setBrandingError(getErrorMessage(err));
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setKindSaving(false);
      }
    }
  }

  async function removeBrandingImage(kind: "banner" | "logo"): Promise<void> {
    if (!isOwner) {
      setBrandingError("Only the server owner can manage server images.");
      return;
    }

    const targetServerId = serverId;
    const currentServer = serverRef.current;

    if (!targetServerId || !currentServer) return;

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    const setKindSaving = kind === "banner" ? setSavingBanner : setSavingLogo;

    setKindSaving(true);
    setBrandingError("");
    setBrandingSuccess("");

    const folder = kind === "banner" ? "banners" : "logos";
    const previousUrl =
      currentServer[kind === "banner" ? "image_url" : "logo_url"];

    try {
      const nextImageUrl = kind === "banner" ? null : currentServer.image_url;
      const nextLogoUrl = kind === "logo" ? null : currentServer.logo_url;

      const { data, error: rpcError } = await supabase.rpc(
        "update_server_branding",
        {
          p_server_id: targetServerId,
          p_image_url: nextImageUrl,
          p_logo_url: nextLogoUrl,
        },
      );

      if (rpcError) throw rpcError;

      if (currentServerIdRef.current !== targetServerId) return;

      const saved = data as {
        image_url: string | null;
        logo_url: string | null;
      };

      const updated = {
        ...currentServer,
        image_url: saved.image_url,
        logo_url: saved.logo_url,
      };

      updateServerCache(targetServerId, updated);

      const oldPath = getStoragePathFromPublicUrl(
        previousUrl,
        targetServerId,
        folder,
      );

      if (oldPath) {
        const { error: removeError } = await supabase.storage
          .from("server-images")
          .remove([oldPath]);

        if (removeError) {
          console.error("Removed image cleanup failed:", removeError);
        }
      }

      setBrandingSuccess(
        `${kind === "banner" ? "Banner" : "Logo"} removed successfully.`,
      );
    } catch (err) {
      if (currentServerIdRef.current === targetServerId) {
        setBrandingError(getErrorMessage(err));
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setKindSaving(false);
      }
    }
  }

  async function addContactLink(input: ContactLinkInput): Promise<void> {
    if (!isOwner) {
      setContactLinksError("Only the server owner can manage contact links.");
      return;
    }

    const targetServerId = serverId;

    if (!targetServerId) return;

    const validationError = validateContactLink(input);

    if (validationError) {
      setContactLinksError(validationError);
      setContactLinksSuccess("");
      return;
    }

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    setSavingContactLinks(true);
    setContactLinksError("");
    setContactLinksSuccess("");

    try {
      const nextOrder =
        contactLinks.reduce(
          (maximum, link) => Math.max(maximum, link.display_order),
          -1,
        ) + 1;

      const { error: insertError } = await supabase
        .from("server_contact_links")
        .insert({
          server_id: targetServerId,
          label: input.label.trim(),
          url: input.url.trim(),
          platform: input.platform,
          display_order: nextOrder,
        });

      if (insertError) throw insertError;

      if (currentServerIdRef.current !== targetServerId) return;

      await queryClient.invalidateQueries({
        queryKey: contactLinksQueryKey,
      });

      setContactLinksSuccess("Contact link added successfully.");
    } catch (err) {
      if (currentServerIdRef.current === targetServerId) {
        setContactLinksError(getErrorMessage(err));
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setSavingContactLinks(false);
      }
    }
  }

  async function updateContactLink(
    linkId: string,
    input: ContactLinkInput,
  ): Promise<void> {
    if (!isOwner) {
      setContactLinksError("Only the server owner can manage contact links.");
      return;
    }

    const targetServerId = serverId;

    if (!targetServerId || !linkId) return;

    const validationError = validateContactLink(input);

    if (validationError) {
      setContactLinksError(validationError);
      setContactLinksSuccess("");
      return;
    }

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    setSavingContactLinks(true);
    setContactLinksError("");
    setContactLinksSuccess("");

    try {
      const { error: updateError } = await supabase
        .from("server_contact_links")
        .update({
          label: input.label.trim(),
          url: input.url.trim(),
          platform: input.platform,
        })
        .eq("id", linkId)
        .eq("server_id", targetServerId);

      if (updateError) throw updateError;

      if (currentServerIdRef.current !== targetServerId) return;

      await queryClient.invalidateQueries({
        queryKey: contactLinksQueryKey,
      });

      setContactLinksSuccess("Contact link updated successfully.");
    } catch (err) {
      if (currentServerIdRef.current === targetServerId) {
        setContactLinksError(getErrorMessage(err));
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setSavingContactLinks(false);
      }
    }
  }

  async function removeContactLink(linkId: string): Promise<void> {
    if (!isOwner) {
      setContactLinksError("Only the server owner can manage contact links.");
      return;
    }

    const targetServerId = serverId;

    if (!targetServerId || !linkId) return;

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    setSavingContactLinks(true);
    setContactLinksError("");
    setContactLinksSuccess("");

    try {
      const { error: deleteError } = await supabase
        .from("server_contact_links")
        .delete()
        .eq("id", linkId)
        .eq("server_id", targetServerId);

      if (deleteError) throw deleteError;

      if (currentServerIdRef.current !== targetServerId) return;

      await queryClient.invalidateQueries({
        queryKey: contactLinksQueryKey,
      });

      setContactLinksSuccess("Contact link removed successfully.");
    } catch (err) {
      if (currentServerIdRef.current === targetServerId) {
        setContactLinksError(getErrorMessage(err));
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setSavingContactLinks(false);
      }
    }
  }

  async function reorderContactLinks(orderedIds: string[]): Promise<void> {
    if (!isOwner) {
      setContactLinksError("Only the server owner can manage contact links.");
      return;
    }

    const targetServerId = serverId;

    if (!targetServerId) return;

    if (
      orderedIds.length !== contactLinks.length ||
      new Set(orderedIds).size !== contactLinks.length ||
      !orderedIds.every((id) => contactLinks.some((link) => link.id === id))
    ) {
      setContactLinksError("Invalid contact link ordering.");
      return;
    }

    const lock = acquireMutation(targetServerId);
    if (!lock) return;

    setSavingContactLinks(true);
    setContactLinksError("");
    setContactLinksSuccess("");

    try {
      for (const [index, id] of orderedIds.entries()) {
        const { error: updateError } = await supabase
          .from("server_contact_links")
          .update({ display_order: index })
          .eq("id", id)
          .eq("server_id", targetServerId);

        if (updateError) throw updateError;
      }

      if (currentServerIdRef.current !== targetServerId) return;

      await queryClient.invalidateQueries({
        queryKey: contactLinksQueryKey,
      });

      setContactLinksSuccess("Contact link order updated.");
    } catch (err) {
      if (currentServerIdRef.current === targetServerId) {
        setContactLinksError(getErrorMessage(err));
        void queryClient.invalidateQueries({
          queryKey: contactLinksQueryKey,
        });
      }
    } finally {
      releaseMutation(lock);

      if (currentServerIdRef.current === targetServerId) {
        setSavingContactLinks(false);
      }
    }
  }

  return {
    server,
    serverName,
    serverDescription,
    monthlyFee,

    loading: Boolean(serverId && (isPending || (server && permissionsPending))),

    saving,
    savingGeneralSettings,
    savingPaymentEnabled,
    savingVisibility,

    savingBanner,
    savingLogo,
    savingBranding,

    savingContactLinks,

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

    brandingError,
    brandingSuccess,
    contactLinksError:
      contactLinksError ||
      (contactLinksQueryError ? getErrorMessage(contactLinksQueryError) : ""),
    contactLinksSuccess,

    contactLinks,
    contactLinksPending,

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

    saveBrandingImage,
    removeBrandingImage,

    addContactLink,
    updateContactLink,
    removeContactLink,
    reorderContactLinks,
  };
}
