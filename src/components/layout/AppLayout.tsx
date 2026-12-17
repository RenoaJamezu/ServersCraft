import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Outlet, useLocation, useParams } from "react-router-dom";
import AppHeader from "./AppHeader";
import AppSidebar from "./AppSidebar";
import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../utils/supabase";
import "../../features/servers/server-workspace.css";

type ServerSummary = {
  id: string;
  name: string;
  owner_user_id: string;
};

type NotificationRecord = {
  status?: string;
};

type ServerPermission = {
  permission_key: string;
};

type PermissionNotification = {
  server_id?: string;
  notification_type?: string;
};

type PlayerMembershipRecord = {
  status: string;
};

function getNotificationStorageKey(
  serverId: string,
  type: "join-requests" | "payments",
) {
  return `serverscraft:${serverId}:${type}:last-viewed`;
}

function getLastViewedAt(key: string): string {
  try {
    const stored = localStorage.getItem(key);

    if (stored) return stored;

    const now = new Date().toISOString();
    localStorage.setItem(key, now);

    return now;
  } catch {
    return new Date().toISOString();
  }
}

function markNotificationViewed(key: string) {
  try {
    localStorage.setItem(key, new Date().toISOString());
  } catch (error) {
    console.error("Unable to save notification state:", error);
  }
}

const PAGE_PERMISSIONS: Record<string, string[]> = {
  players: ["players.view"],
  "join-requests": ["join_requests.view"],
  payments: ["payments.view"],
  transactions: ["income.view", "payments.view"],
  expenses: ["expenses.view"],
  reports: ["reports.view"],
  staff: ["staff.view"],
  memberships: ["membership_administration.view"],
  offers: ["offers.view"],
  "audit-logs": ["audit_logs.view"],
  settings: ["server.settings.view"],
};

const PLAYER_ONLY_PAGES = ["available-offers", "purchases", "payment-history"];

const PERMISSION_NOTIFICATION_TYPES = [
  "staff_invitation_accepted",
  "staff_role_changed",
  "staff_access_removed",
];

export default function AppLayout() {
  const { serverId } = useParams<{ serverId: string }>();
  const location = useLocation();
  const { user } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [server, setServer] = useState<ServerSummary | null>(null);
  const [loadedServerId, setLoadedServerId] = useState<string | null>(null);
  const [serverLoading, setServerLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const [permissions, setPermissions] = useState<string[]>([]);
  const [permissionsServerId, setPermissionsServerId] = useState<string | null>(
    null,
  );
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [permissionsError, setPermissionsError] = useState<string | null>(null);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [hasPlatformAuditPermission, setHasPlatformAuditPermission] =
    useState(false);

  const [hasPlayerMembership, setHasPlayerMembership] = useState(false);
  const [playerMembershipServerId, setPlayerMembershipServerId] = useState<
    string | null
  >(null);
  const [playerMembershipLoading, setPlayerMembershipLoading] = useState(false);
  const [playerMembershipError, setPlayerMembershipError] = useState<
    string | null
  >(null);

  const [showJoinRequestsNotification, setShowJoinRequestsNotification] =
    useState(false);
  const [showPaymentsNotification, setShowPaymentsNotification] =
    useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let cancelled = false;

    async function loadServer() {
      setServer(null);
      setLoadedServerId(null);
      setServerError(null);

      setPermissions([]);
      setPermissionsServerId(null);
      setPermissionsError(null);
      setPermissionsLoading(false);
      setIsPlatformAdmin(false);
      setHasPlatformAuditPermission(false);

      setHasPlayerMembership(false);
      setPlayerMembershipServerId(null);
      setPlayerMembershipError(null);
      setPlayerMembershipLoading(false);

      if (!serverId || !user?.id) {
        setServerLoading(false);
        return;
      }

      setServerLoading(true);

      try {
        const { data, error } = await supabase
          .from("servers")
          .select("id, name, owner_user_id")
          .eq("id", serverId)
          .maybeSingle();

        if (cancelled) return;

        if (error) {
          console.error("Unable to load server navigation:", error);
          setServerError("Unable to verify server access. Please try again.");
          return;
        }

        if (!data) {
          setServerError(
            "This server could not be found or you don't have access to it.",
          );
          return;
        }

        setServer(data);
        setLoadedServerId(data.id);
      } catch (error) {
        if (!cancelled) {
          console.error("Unable to load server navigation:", error);
          setServerError("Unable to verify server access. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setServerLoading(false);
        }
      }
    }

    void loadServer();

    return () => {
      cancelled = true;
    };
  }, [serverId, user?.id]);

  const isCurrentServerReady = Boolean(
    serverId && server && server.id === serverId && loadedServerId === serverId,
  );

  const isServerOwner = Boolean(
    user?.id && isCurrentServerReady && server?.owner_user_id === user.id,
  );

  useEffect(() => {
    let cancelled = false;

    async function loadPlayerMembership() {
      if (!serverId || !user?.id || !isCurrentServerReady || !server) {
        setHasPlayerMembership(false);
        setPlayerMembershipServerId(null);
        setPlayerMembershipLoading(false);
        setPlayerMembershipError(null);
        return;
      }

      if (server.owner_user_id === user.id) {
        setHasPlayerMembership(false);
        setPlayerMembershipServerId(serverId);
        setPlayerMembershipLoading(false);
        setPlayerMembershipError(null);
        return;
      }

      setPlayerMembershipLoading(true);
      setPlayerMembershipServerId(null);
      setPlayerMembershipError(null);
      setHasPlayerMembership(false);

      try {
        const { data, error } = await supabase
          .from("players")
          .select("status")
          .eq("server_id", serverId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (cancelled) return;

        if (error) {
          console.error("Unable to verify player membership:", error);
          setPlayerMembershipError(
            "Unable to verify your membership access. Please try again.",
          );
          return;
        }

        const player = data as PlayerMembershipRecord | null;

        setHasPlayerMembership(Boolean(player && player.status !== "banned"));
        setPlayerMembershipServerId(serverId);
      } catch (error) {
        if (cancelled) return;

        console.error("Unable to verify player membership:", error);
        setPlayerMembershipError(
          "Unable to verify your membership access. Please try again.",
        );
      } finally {
        if (!cancelled) {
          setPlayerMembershipLoading(false);
        }
      }
    }

    void loadPlayerMembership();

    return () => {
      cancelled = true;
    };
  }, [
    serverId,
    isCurrentServerReady,
    server?.id,
    server?.owner_user_id,
    user?.id,
  ]);

  useEffect(() => {
    if (!serverId || !user?.id || !isCurrentServerReady) return;

    let cancelled = false;

    const channel = supabase
      .channel(`player-membership-access-${serverId}-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "players",
          filter: `user_id=eq.${user.id}`,
        },
        async (payload) => {
          const changedPlayer = payload.new as
            | (PlayerMembershipRecord & { server_id?: string })
            | undefined;

          const oldPlayer = payload.old as { server_id?: string } | undefined;

          if (
            changedPlayer?.server_id !== serverId &&
            oldPlayer?.server_id !== serverId
          ) {
            return;
          }

          setPlayerMembershipLoading(true);
          setPlayerMembershipServerId(null);
          setPlayerMembershipError(null);

          try {
            const { data, error } = await supabase
              .from("players")
              .select("status")
              .eq("server_id", serverId)
              .eq("user_id", user.id)
              .maybeSingle();

            if (cancelled) return;

            if (error) {
              console.error("Unable to refresh player membership:", error);
              setHasPlayerMembership(false);
              setPlayerMembershipError(
                "Unable to verify your membership access. Please try again.",
              );
            } else {
              const player = data as PlayerMembershipRecord | null;

              setHasPlayerMembership(
                Boolean(player && player.status !== "banned"),
              );
              setPlayerMembershipServerId(serverId);
            }
          } catch (error) {
            if (cancelled) return;

            console.error("Unable to refresh player membership:", error);
            setHasPlayerMembership(false);
            setPlayerMembershipError(
              "Unable to verify your membership access. Please try again.",
            );
          } finally {
            if (!cancelled) {
              setPlayerMembershipLoading(false);
            }
          }
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Player membership subscription failed:", status);
        }
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [serverId, isCurrentServerReady, user?.id]);

  useEffect(() => {
    let active = true;
    let requestId = 0;

    async function refreshPermissions() {
      if (!serverId || !user?.id || !isCurrentServerReady) return;

      const currentRequestId = ++requestId;

      setPermissionsLoading(true);
      setPermissionsServerId(null);
      setPermissionsError(null);

      try {
        const [
          platformAdminResult,
          permissionsResult,
          platformAuditPermissionResult,
        ] = await Promise.all([
          supabase.rpc("is_platform_admin"),
          supabase.rpc("get_server_permissions", {
            p_server_id: serverId,
          }),
          supabase.rpc("has_platform_permission", {
            p_permission: "audit_logs.view",
          }),
        ]);

        if (!active || currentRequestId !== requestId) return;

        if (platformAdminResult.error) {
          console.error(
            "Unable to verify platform admin status:",
            platformAdminResult.error,
          );
          setPermissionsError(
            "Unable to verify your server permissions. Please try again.",
          );
          return;
        }

        if (permissionsResult.error) {
          console.error(
            "Unable to load server permissions:",
            permissionsResult.error,
          );
          setPermissionsError(
            "Unable to verify your server permissions. Please try again.",
          );
          return;
        }

        if (platformAuditPermissionResult.error) {
          console.error(
            "Unable to verify platform audit permission:",
            platformAuditPermissionResult.error,
          );
        }

        const rows = (permissionsResult.data ?? []) as ServerPermission[];

        setIsPlatformAdmin(platformAdminResult.data === true);
        setHasPlatformAuditPermission(
          platformAuditPermissionResult.error
            ? false
            : platformAuditPermissionResult.data === true,
        );
        setPermissions(rows.map((permission) => permission.permission_key));
        setPermissionsServerId(serverId);
      } catch (error) {
        if (!active || currentRequestId !== requestId) return;

        console.error("Unable to load server permissions:", error);
        setPermissionsError(
          "Unable to verify your server permissions. Please try again.",
        );
      } finally {
        if (active && currentRequestId === requestId) {
          setPermissionsLoading(false);
        }
      }
    }

    if (!serverId || !user?.id || !isCurrentServerReady) {
      setPermissions([]);
      setPermissionsServerId(null);
      setPermissionsLoading(false);
      setPermissionsError(null);
      setIsPlatformAdmin(false);
      setHasPlatformAuditPermission(false);

      return () => {
        active = false;
        requestId++;
      };
    }

    if (isServerOwner) {
      setPermissions([]);
      setPermissionsServerId(serverId);
      setPermissionsLoading(false);
      setPermissionsError(null);
      setIsPlatformAdmin(false);
      setHasPlatformAuditPermission(false);

      return () => {
        active = false;
        requestId++;
      };
    }

    void refreshPermissions();

    const channel = supabase
      .channel(`staff-permission-updates-${serverId}-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_user_id=eq.${user.id}`,
        },
        (payload) => {
          const notification = payload.new as PermissionNotification;

          if (
            notification.server_id !== serverId ||
            !PERMISSION_NOTIFICATION_TYPES.includes(
              notification.notification_type ?? "",
            )
          ) {
            return;
          }

          void refreshPermissions();
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Staff permission subscription failed:", status);
        }
      });

    return () => {
      active = false;
      requestId++;
      void supabase.removeChannel(channel);
    };
  }, [serverId, user?.id, isCurrentServerReady, isServerOwner]);

  const currentPermissions =
    permissionsServerId === serverId ? permissions : [];

  const currentIsPlatformAdmin =
    permissionsServerId === serverId && isPlatformAdmin;

  const currentHasPlatformAuditPermission =
    permissionsServerId === serverId && hasPlatformAuditPermission;

  const sidebarPermissions = currentHasPlatformAuditPermission
    ? [...currentPermissions, "audit_logs.view"]
    : currentPermissions;

  // get_server_permissions returns effective server permissions.
  // Platform audit access is checked separately and requires an explicit grant.
  const can = (permission: string) =>
    isServerOwner ||
    (permission === "server.settings.view" && currentIsPlatformAdmin) ||
    (permission === "audit_logs.view" && currentHasPlatformAuditPermission) ||
    currentPermissions.includes(permission);

  const isDashboard = location.pathname === "/dashboard";
  const isAccountSettings = location.pathname === "/account/settings";
  const isPlayersPage = location.pathname.endsWith("/players");
  const isPaymentsPage = location.pathname.endsWith("/payments");
  const isTransactionsPage = location.pathname.endsWith("/transactions");
  const isExpensesPage = location.pathname.endsWith("/expenses");
  const isReportsPage = location.pathname.endsWith("/reports");
  const isJoinRequestsPage = location.pathname.endsWith("/join-requests");
  const isStaffPage = location.pathname.endsWith("/staff");
  const isOffersPage = location.pathname.endsWith("/offers");
  const isAuditLogsPage = location.pathname.endsWith("/audit-logs");
  const isSettingsPage = location.pathname.endsWith("/settings");
  const isMembershipPage = location.pathname.endsWith("/membership");
  const isMembershipAdministrationPage =
    location.pathname.endsWith("/memberships");

  const activePlayerPage = PLAYER_ONLY_PAGES.find((page) =>
    location.pathname.endsWith(`/${page}`),
  );

  const isPlayerOnlyPage = Boolean(activePlayerPage);

  const activeProtectedPage = useMemo(() => {
    const page = Object.keys(PAGE_PERMISSIONS).find((key) =>
      location.pathname.endsWith(`/${key}`),
    );

    return page ?? null;
  }, [location.pathname]);

  const hasPagePermission = activeProtectedPage
    ? PAGE_PERMISSIONS[activeProtectedPage].some(can)
    : true;

  const hasMembershipAccess =
    isServerOwner || can("membership.view") || hasPlayerMembership;

  const isMembershipLoading = Boolean(
    isMembershipPage &&
    serverId &&
    (!isCurrentServerReady ||
      serverLoading ||
      playerMembershipLoading ||
      (!playerMembershipError &&
        playerMembershipServerId !== serverId &&
        !isServerOwner)),
  );

  const isMembershipError = Boolean(
    isMembershipPage && (serverError || playerMembershipError),
  );

  const isPlayerPageLoading = Boolean(
    isPlayerOnlyPage &&
    serverId &&
    (!isCurrentServerReady ||
      serverLoading ||
      playerMembershipLoading ||
      (!playerMembershipError && playerMembershipServerId !== serverId)),
  );

  const isPlayerPageError = Boolean(
    isPlayerOnlyPage && (serverError || playerMembershipError),
  );

  useEffect(() => {
    setShowJoinRequestsNotification(false);
    setShowPaymentsNotification(false);

    if (!serverId || !isServerOwner || !user?.id) return;

    let cancelled = false;

    const joinRequestsKey = getNotificationStorageKey(
      serverId,
      "join-requests",
    );
    const paymentsKey = getNotificationStorageKey(serverId, "payments");

    const viewingJoinRequests = isJoinRequestsPage;
    const viewingPayments = isPaymentsPage;

    const joinRequestsLastViewed = viewingJoinRequests
      ? new Date().toISOString()
      : getLastViewedAt(joinRequestsKey);

    const paymentsLastViewed = viewingPayments
      ? new Date().toISOString()
      : getLastViewedAt(paymentsKey);

    if (viewingJoinRequests) {
      markNotificationViewed(joinRequestsKey);
    }

    if (viewingPayments) {
      markNotificationViewed(paymentsKey);
    }

    function handleJoinRequestInsert(record: NotificationRecord) {
      if (record.status !== "pending" || cancelled) return;

      if (viewingJoinRequests) {
        markNotificationViewed(joinRequestsKey);
        setShowJoinRequestsNotification(false);
        return;
      }

      setShowJoinRequestsNotification(true);
    }

    function handlePaymentInsert(record: NotificationRecord) {
      if (record.status !== "pending" || cancelled) return;

      if (viewingPayments) {
        markNotificationViewed(paymentsKey);
        setShowPaymentsNotification(false);
        return;
      }

      setShowPaymentsNotification(true);
    }

    const channel = supabase
      .channel(`server-notifications-${serverId}-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "server_join_requests",
          filter: `server_id=eq.${serverId}`,
        },
        (payload) => {
          handleJoinRequestInsert(payload.new as NotificationRecord);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "server_payments",
          filter: `server_id=eq.${serverId}`,
        },
        (payload) => {
          handlePaymentInsert(payload.new as NotificationRecord);
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Server notification subscription failed:", status);
        }
      });

    async function loadExistingNotifications() {
      if (!viewingJoinRequests) {
        const { data, error } = await supabase
          .from("server_join_requests")
          .select("id")
          .eq("server_id", serverId)
          .eq("status", "pending")
          .gt("created_at", joinRequestsLastViewed)
          .limit(1);

        if (cancelled) return;

        if (error) {
          console.error("Unable to load join request notifications:", error);
        } else {
          setShowJoinRequestsNotification(Boolean(data?.length));
        }
      }

      if (!viewingPayments) {
        const { data, error } = await supabase
          .from("server_payments")
          .select("id")
          .eq("server_id", serverId)
          .eq("status", "pending")
          .gt("created_at", paymentsLastViewed)
          .limit(1);

        if (cancelled) return;

        if (error) {
          console.error("Unable to load payment notifications:", error);
        } else {
          setShowPaymentsNotification(Boolean(data?.length));
        }
      }
    }

    void loadExistingNotifications();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [serverId, isServerOwner, user?.id, isJoinRequestsPage, isPaymentsPage]);

  const isPermissionProtectedPage = Boolean(serverId && activeProtectedPage);

  const isPermissionLoading =
    isPermissionProtectedPage &&
    (!isCurrentServerReady ||
      serverLoading ||
      (!isServerOwner &&
        !permissionsError &&
        permissionsServerId !== serverId) ||
      permissionsLoading);

  const isPermissionError =
    isPermissionProtectedPage && (serverError || permissionsError);

  const title = isDashboard
    ? "Personal workspace"
    : isAccountSettings
      ? "Account Settings"
      : isPlayersPage
        ? "Players"
        : isPaymentsPage
          ? "Payments"
          : isTransactionsPage
            ? "Transactions"
            : isExpensesPage
              ? "Expenses"
              : isReportsPage
                ? "Reports"
                : isJoinRequestsPage
                  ? "Join Requests"
                  : isStaffPage
                    ? "Staff"
                    : isOffersPage
                      ? "Offers"
                      : isAuditLogsPage
                        ? "Audit Logs"
                        : isSettingsPage
                          ? "Server Settings"
                          : isMembershipAdministrationPage
                            ? "Membership Administration"
                            : isMembershipPage
                              ? "Membership"
                              : activePlayerPage === "available-offers"
                                ? "Available Offers"
                                : activePlayerPage === "purchases"
                                  ? "My Purchases"
                                  : activePlayerPage === "payment-history"
                                    ? "Payment History"
                                    : server?.name || "Server Workspace";

  const subtitle = isDashboard
    ? "Manage your Minecraft communities"
    : isAccountSettings
      ? "Manage your personal account"
      : isPlayersPage ||
          isPaymentsPage ||
          isTransactionsPage ||
          isExpensesPage ||
          isReportsPage ||
          isJoinRequestsPage ||
          isStaffPage ||
          isOffersPage ||
          isAuditLogsPage ||
          isSettingsPage ||
          isMembershipAdministrationPage
        ? server?.name || "Server management"
        : isMembershipPage || isPlayerOnlyPage
          ? server?.name || "Your player workspace"
          : "Server overview";

  const isPersonalWorkspace =
    isDashboard ||
    isAccountSettings ||
    location.pathname === "/discover";

  const isServerWorkspaceRoute = Boolean(serverId);

  function wrapServerWorkspace(content: ReactNode) {
    if (!isServerWorkspaceRoute) {
      return content;
    }

    return (
      <div className="dash-root server-workspace-shell min-w-0">
        {content}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full min-w-0 bg-zinc-950 text-zinc-100">
      <AppSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isServerOwner={isServerOwner}
        isPlatformAdmin={currentIsPlatformAdmin}
        hasPlayerMembership={
          playerMembershipServerId === serverId && hasPlayerMembership
        }
        permissions={sidebarPermissions}
        showJoinRequestsNotification={showJoinRequestsNotification}
        showPaymentsNotification={showPaymentsNotification}
      />

      <div className="min-w-0 w-full flex-1 overflow-x-clip">
        <AppHeader
          title={title}
          subtitle={subtitle}
          onMenuClick={() => setSidebarOpen(true)}
          alignWithPersonalWorkspace={isPersonalWorkspace}
          variant={isServerWorkspaceRoute ? "server-workspace" : "default"}
        />

        {wrapServerWorkspace(
          isMembershipLoading || isPlayerPageLoading ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="text-sm text-zinc-400">
              Verifying membership access...
            </div>
          </div>
        ) : isMembershipError || isPlayerPageError ? (
          <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-5 py-12">
            <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center">
              <h2 className="text-lg font-semibold text-white">
                Unable to verify access
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {serverError || playerMembershipError}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
              >
                Try again
              </button>
            </div>
          </div>
        ) : isMembershipPage && !hasMembershipAccess ? (
          <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-5 py-12">
            <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center">
              <h2 className="text-lg font-semibold text-white">
                Membership unavailable
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Your membership page becomes available after the server owner
                approves your application.
              </p>
            </div>
          </div>
        ) : isPlayerOnlyPage && !hasPlayerMembership ? (
          <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-5 py-12">
            <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center">
              <h2 className="text-lg font-semibold text-white">
                Player access required
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                These pages are available to players of this server. Your player
                access becomes available after the server owner approves your
                application.
              </p>
            </div>
          </div>
        ) : isPermissionLoading ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="text-sm text-zinc-400">
              Verifying server permissions...
            </div>
          </div>
        ) : isPermissionError ? (
          <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-5 py-12">
            <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center">
              <h2 className="text-lg font-semibold text-white">
                Unable to verify access
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {serverError || permissionsError}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
              >
                Try again
              </button>
            </div>
          </div>
        ) : isPermissionProtectedPage && !hasPagePermission ? (
          <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-5 py-12">
            <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/10 text-amber-400">
                <span className="text-xl font-semibold">!</span>
              </div>

              <h2 className="text-lg font-semibold text-white">
                Permission required
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Your assigned staff role does not have permission to access this
                page.
              </p>
            </div>
          </div>
          ) : isAccountSettings ? (
            <main className="w-full py-6 sm:py-8">
              <Outlet />
            </main>
          ) : (
            <Outlet context={{ can }} />
          ),
        )}
      </div>
    </div>
  );
}
