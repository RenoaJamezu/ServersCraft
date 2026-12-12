
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock3, Send, ShieldAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import {
  getErrorMessage,
  type ApplicationAnswers,
  type ApplicationForm,
  type ApplicationQuestion,
  type ApplicationRecord,
  type MembershipRecord,
  type ServerRecord,
} from "../utils/discoveryHelpers";

type ServerStatus = {
  label: string;
  buttonLabel: string;
  disabled: boolean;
  icon: LucideIcon;
  style: string;
  buttonStyle: string;
};

type ApplicantData = {
  applications: ApplicationRecord[];
  memberships: MembershipRecord[];
};

const INITIAL_FORM: ApplicationForm = {
  minecraftUsername: "",
  minecraftEdition: "",
  discordUsername: "",
  message: "",
  answers: {},
};

async function fetchDiscoverServers(
  searchTerm: string,
): Promise<ServerRecord[]> {
  const { data, error } = await supabase.rpc("discover_servers", {
    p_search: searchTerm.trim() || null,
  });

  if (error) throw error;

  return (data ?? []) as ServerRecord[];
}

async function fetchApplicantData(userId: string): Promise<ApplicantData> {
  const [applicationResult, membershipResult] = await Promise.all([
    supabase
      .from("server_join_requests")
      .select("server_id, status, created_at")
      .eq("user_id", userId),

    supabase
      .from("server_memberships")
      .select("server_id, access_status, membership_kind")
      .eq("user_id", userId),
  ]);

  if (applicationResult.error) throw applicationResult.error;
  if (membershipResult.error) throw membershipResult.error;

  return {
    applications: (applicationResult.data ?? []) as ApplicationRecord[],
    memberships: (membershipResult.data ?? []) as MembershipRecord[],
  };
}

async function fetchApplicationQuestions(
  serverId: string,
): Promise<ApplicationQuestion[]> {
  const { data, error } = await supabase.rpc(
    "get_server_application_questions",
    {
      p_server_id: serverId,
    },
  );

  if (error) throw error;

  return (data ?? []) as ApplicationQuestion[];
}

function hasAnswer(value: ApplicationAnswers[string] | undefined) {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;

  return true;
}

export function useDiscoverServers() {
  const { user, username } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");
  const [actionError, setActionError] = useState("");

  const [viewingServer, setViewingServer] = useState<ServerRecord | null>(null);
  const [selectedServer, setSelectedServer] = useState<ServerRecord | null>(
    null,
  );

  const [form, setForm] = useState<ApplicationForm>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const serversQueryKey = ["discover-servers", appliedSearch.trim()] as const;
  const applicantQueryKey = ["discover-applicant-data", userId] as const;

  const {
    data: servers = [],
    isPending: serversPending,
    error: serversError,
  } = useQuery({
    queryKey: serversQueryKey,
    queryFn: () => fetchDiscoverServers(appliedSearch),
  });

  const {
    data: applicantData,
    isPending: applicantPending,
    error: applicantError,
  } = useQuery({
    queryKey: applicantQueryKey,
    enabled: Boolean(userId),
    queryFn: () => {
      if (!userId) {
        throw new Error("Unable to identify your account.");
      }

      return fetchApplicantData(userId);
    },
  });

  const {
    data: applicationQuestions = [],
    isPending: applicationQuestionsLoading,
    error: applicationQuestionsError,
  } = useQuery({
    queryKey: ["server-application-questions", selectedServer?.server_id],
    enabled: Boolean(selectedServer),
    queryFn: () => {
      if (!selectedServer) {
        throw new Error("No server selected.");
      }

      return fetchApplicationQuestions(selectedServer.server_id);
    },
  });

  const applications = applicantData?.applications ?? [];
  const memberships = applicantData?.memberships ?? [];

  const loading = serversPending || (Boolean(userId) && applicantPending);

  useEffect(() => {
    const error = serversError ?? applicantError;

    if (error) {
      console.error("Failed to load discover servers page:", error);
      setPageError(getErrorMessage(error));
    } else {
      setPageError("");
    }
  }, [serversError, applicantError]);

  const loadServers = useCallback(
    async (searchTerm = "") => {
      const normalizedSearch = searchTerm.trim();

      await queryClient.fetchQuery({
        queryKey: ["discover-servers", normalizedSearch],
        queryFn: () => fetchDiscoverServers(normalizedSearch),
        staleTime: 0,
      });

      setAppliedSearch(normalizedSearch);
    },
    [queryClient],
  );

  const loadData = useCallback(
    async (searchTerm = "") => {
      const normalizedSearch = searchTerm.trim();

      setPageError("");

      try {
        await Promise.all([
          loadServers(normalizedSearch),
          userId
            ? queryClient.fetchQuery({
              queryKey: ["discover-applicant-data", userId],
              queryFn: () => fetchApplicantData(userId),
              staleTime: 0,
            })
            : Promise.resolve(),
        ]);

        setAppliedSearch(normalizedSearch);
      } catch (error) {
        console.error("Failed to load discover servers page:", error);
        setPageError(getErrorMessage(error));
      }
    },
    [loadServers, queryClient, userId],
  );

  useEffect(() => {
    if (!userId) return;

    let active = true;

    const refreshSilently = () => {
      if (!active) return;

      void queryClient.invalidateQueries({
        queryKey: ["discover-servers"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["discover-applicant-data", userId],
      });
    };

    const channel = supabase
      .channel(`discover-servers-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "servers",
        },
        refreshSilently,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_join_requests",
          filter: `user_id=eq.${userId}`,
        },
        refreshSilently,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_memberships",
          filter: `user_id=eq.${userId}`,
        },
        refreshSilently,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Discovery realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState !== "visible") return;

      void queryClient.invalidateQueries({
        queryKey: ["discover-servers"],
      });

      if (userId) {
        void queryClient.invalidateQueries({
          queryKey: ["discover-applicant-data", userId],
        });
      }

      if (selectedServer) {
        void queryClient.invalidateQueries({
          queryKey: ["server-application-questions", selectedServer.server_id],
        });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [userId, queryClient, selectedServer]);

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

  function updateApplicationAnswer(
    questionId: string,
    answer: ApplicationAnswers[string] | undefined,
  ) {
    setForm((current) => {
      const answers = { ...current.answers };

      if (answer === undefined) {
        delete answers[questionId];
      } else {
        answers[questionId] = answer;
      }

      return { ...current, answers };
    });
  }

  async function handleSubmitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedServer || submitting) return;

    const minecraftUsername = form.minecraftUsername.trim();
    const minecraftEdition = form.minecraftEdition;
    const discordUsername = form.discordUsername.trim();
    const message = form.message.trim();

    if (!minecraftUsername || minecraftUsername.length > 32) {
      setActionError("Minecraft username must be between 1 and 32 characters.");
      return;
    }

    if (minecraftEdition !== "java" && minecraftEdition !== "bedrock") {
      setActionError("Please select your Minecraft edition.");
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

    if (applicationQuestionsLoading) {
      setActionError("Please wait for the application questions to load.");
      return;
    }

    if (applicationQuestionsError) {
      setActionError(
        "Unable to load this server's application questions. Please close the form and try again.",
      );
      return;
    }

    for (const question of applicationQuestions) {
      if (
        question.is_required &&
        !hasAnswer(form.answers[question.question_id])
      ) {
        setActionError(`Please answer: ${question.prompt}`);
        return;
      }
    }

    const applicationAnswers = applicationQuestions
      .filter((question) => hasAnswer(form.answers[question.question_id]))
      .map((question) => ({
        question_id: question.question_id,
        answer: form.answers[question.question_id],
      }));

    setSubmitting(true);
    setActionError("");

    try {
      const { error } = await supabase.rpc("submit_server_join_request", {
        p_server_id: selectedServer.server_id,
        p_minecraft_username: minecraftUsername,
        p_minecraft_edition: minecraftEdition,
        p_discord_username: discordUsername || null,
        p_message: message || null,
        p_application_answers: applicationAnswers,
      });

      if (error) throw error;

      setSelectedServer(null);
      setForm(INITIAL_FORM);

      await queryClient.invalidateQueries({
        queryKey: ["discover-applicant-data", userId],
      });
    } catch (error) {
      console.error("Application submission failed:", error);
      setActionError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function getServerStatus(serverId: string): ServerStatus {
    const membership = membershipByServer.get(serverId);

    if (membership?.access_status === "banned") {
      return {
        label: "Access restricted",
        buttonLabel: "You are banned from this server",
        disabled: true,
        icon: ShieldAlert,
        style: "border-red-500/20 bg-red-500/10 text-red-400",
        buttonStyle: "border-red-500/20 bg-red-500/10 text-red-400",
      };
    }

    if (membership?.access_status === "active") {
      return {
        label: "Already a member",
        buttonLabel: "Already a member",
        disabled: true,
        icon: CheckCircle2,
        style: "border-zinc-700 bg-zinc-800 text-zinc-400",
        buttonStyle: "border-zinc-700 bg-zinc-800 text-zinc-500",
      };
    }

    const application = latestApplications.get(serverId);

    if (application?.status === "pending") {
      return {
        label: "Application pending",
        buttonLabel: "Application pending",
        disabled: true,
        icon: Clock3,
        style: "border-amber-500/20 bg-amber-500/10 text-amber-400",
        buttonStyle: "border-amber-500/20 bg-amber-500/10 text-amber-400",
      };
    }

    if (application?.status === "approved") {
      return {
        label: "Application approved",
        buttonLabel: "Application approved",
        disabled: true,
        icon: CheckCircle2,
        style: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
        buttonStyle: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
      };
    }

    const label =
      application?.status === "rejected" ? "Apply again" : "Apply to join";

    return {
      label,
      buttonLabel: label,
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
    applicationQuestions,
    applicationQuestionsLoading,
    applicationQuestionsError,
    updateApplicationAnswer,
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
