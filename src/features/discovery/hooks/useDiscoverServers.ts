import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { CheckCircle2, Clock3, Send, ShieldAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import {
  getErrorMessage,
  type ApplicationForm,
  type ApplicationRecord,
  type MembershipRecord,
  type ServerRecord,
} from "../utils/discoveryHelpers";

type ServerStatus = {
  label: string;
  disabled: boolean;
  icon: LucideIcon;
  style: string;
  buttonStyle: string;
};

const INITIAL_FORM: ApplicationForm = {
  minecraftUsername: "",
  discordUsername: "",
  message: "",
};

export function useDiscoverServers() {
  const { user, username } = useAuth();

  const [servers, setServers] = useState<ServerRecord[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [memberships, setMemberships] = useState<MembershipRecord[]>([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");
  const [actionError, setActionError] = useState("");

  const [viewingServer, setViewingServer] = useState<ServerRecord | null>(null);
  const [selectedServer, setSelectedServer] = useState<ServerRecord | null>(
    null,
  );

  const [form, setForm] = useState<ApplicationForm>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const loadServers = useCallback(async (searchTerm = "") => {
    const { data, error } = await supabase.rpc("discover_servers", {
      p_search: searchTerm.trim() || null,
    });

    if (error) throw error;

    setServers((data ?? []) as ServerRecord[]);
  }, []);

  const loadApplicantData = useCallback(async () => {
    if (!user) return;

    const [applicationResult, membershipResult] = await Promise.all([
      supabase
        .from("server_join_requests")
        .select("server_id, status, created_at")
        .eq("user_id", user.id),

      supabase
        .from("server_memberships")
        .select("server_id, access_status, membership_kind")
        .eq("user_id", user.id),
    ]);

    if (applicationResult.error) throw applicationResult.error;
    if (membershipResult.error) throw membershipResult.error;

    setApplications((applicationResult.data ?? []) as ApplicationRecord[]);
    setMemberships((membershipResult.data ?? []) as MembershipRecord[]);
  }, [user]);

  const loadData = useCallback(
    async (searchTerm = "") => {
      setPageError("");

      try {
        await Promise.all([loadServers(searchTerm), loadApplicantData()]);
      } catch (error) {
        console.error("Failed to load discover servers page:", error);
        setPageError(getErrorMessage(error));
      }
    },
    [loadApplicantData, loadServers],
  );

  useEffect(() => {
    let cancelled = false;

    async function initialLoad() {
      setLoading(true);

      try {
        await Promise.all([loadServers(), loadApplicantData()]);
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load discover servers page:", error);
          setPageError(getErrorMessage(error));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void initialLoad();

    return () => {
      cancelled = true;
    };
  }, [loadApplicantData, loadServers]);

  const latestApplications = useMemo(() => {
    const result = new Map<string, ApplicationRecord>();

    for (const application of applications) {
      const existing = result.get(application.server_id);

      if (
        !existing ||
        new Date(application.created_at).getTime() >
          new Date(existing.created_at).getTime()
      ) {
        result.set(application.server_id, application);
      }
    }

    return result;
  }, [applications]);

  const membershipByServer = useMemo(() => {
    return new Map(
      memberships.map((membership) => [membership.server_id, membership]),
    );
  }, [memberships]);

  const isActiveMember = useCallback(
    (serverId: string) =>
      membershipByServer.get(serverId)?.access_status === "active",
    [membershipByServer],
  );

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRefreshing(true);
    setPageError("");

    try {
      await loadServers(search);
    } catch (error) {
      console.error("Server search failed:", error);
      setPageError(getErrorMessage(error));
    } finally {
      setRefreshing(false);
    }
  }

  function openServerDetails(server: ServerRecord) {
    setViewingServer(server);
  }

  function closeServerDetails() {
    setViewingServer(null);
  }

  function openApplication(server: ServerRecord) {
    setActionError("");
    setForm({
      ...INITIAL_FORM,
      minecraftUsername: username ?? "",
    });
    setSelectedServer(server);
  }

  function closeApplication() {
    if (submitting) return;

    setSelectedServer(null);
    setActionError("");
  }

  async function handleSubmitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedServer || submitting) return;

    const minecraftUsername = form.minecraftUsername.trim();
    const discordUsername = form.discordUsername.trim();
    const message = form.message.trim();

    if (!minecraftUsername || minecraftUsername.length > 32) {
      setActionError("Minecraft username must be between 1 and 32 characters.");
      return;
    }

    if (discordUsername.length > 100) {
      setActionError("Discord username cannot exceed 100 characters.");
      return;
    }

    if (message.length > 1000) {
      setActionError("Application message cannot exceed 1,000 characters.");
      return;
    }

    setSubmitting(true);
    setActionError("");

    try {
      const { error } = await supabase.rpc("submit_server_join_request", {
        p_server_id: selectedServer.server_id,
        p_minecraft_username: minecraftUsername,
        p_discord_username: discordUsername || null,
        p_message: message || null,
      });

      if (error) throw error;

      setSelectedServer(null);
      await loadData(search);
    } catch (error) {
      console.error("Application submission failed:", error);
      setActionError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function getServerStatus(serverId: string): ServerStatus {
    const membership = membershipByServer.get(serverId);

    if (membership?.access_status === "active") {
      return {
        label: "Already a member",
        disabled: true,
        icon: CheckCircle2,
        style: "border-zinc-700 bg-zinc-800 text-zinc-400",
        buttonStyle: "border-zinc-700 bg-zinc-800 text-zinc-500",
      };
    }

    if (membership?.access_status === "banned") {
      return {
        label: "Access restricted",
        disabled: true,
        icon: ShieldAlert,
        style: "border-red-500/20 bg-red-500/10 text-red-400",
        buttonStyle: "border-red-500/20 bg-red-500/10 text-red-400",
      };
    }

    const application = latestApplications.get(serverId);

    if (application?.status === "pending") {
      return {
        label: "Application pending",
        disabled: true,
        icon: Clock3,
        style: "border-amber-500/20 bg-amber-500/10 text-amber-400",
        buttonStyle: "border-amber-500/20 bg-amber-500/10 text-amber-400",
      };
    }

    if (application?.status === "approved") {
      return {
        label: "Application approved",
        disabled: true,
        icon: CheckCircle2,
        style: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
        buttonStyle: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
      };
    }

    return {
      label:
        application?.status === "rejected" ? "Apply again" : "Apply to join",
      disabled: false,
      icon: Send,
      style: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
      buttonStyle:
        "border-emerald-400 bg-emerald-400 text-zinc-950 hover:bg-emerald-300",
    };
  }

  return {
    servers,
    search,
    setSearch,
    loading,
    refreshing,
    pageError,
    setPageError,
    actionError,
    setActionError,
    viewingServer,
    openServerDetails,
    closeServerDetails,
    selectedServer,
    form,
    setForm,
    submitting,
    loadData,
    loadServers,
    isActiveMember,
    handleSearch,
    openApplication,
    closeApplication,
    handleSubmitApplication,
    getServerStatus,
  };
}
