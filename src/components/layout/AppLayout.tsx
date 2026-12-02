import { useEffect, useState } from "react";
import { Outlet, useLocation, useParams } from "react-router-dom";
import AppHeader from "./AppHeader";
import AppSidebar from "./AppSidebar";
import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../utils/supabase";

type ServerSummary = {
  id: string;
  name: string;
  owner_user_id: string;
};

type NotificationRecord = {
  status?: string;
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

    // First-time setup: don't treat existing records as new.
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

export default function AppLayout() {
  const { serverId } = useParams<{ serverId: string }>();
  const location = useLocation();
  const { user } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [server, setServer] = useState<ServerSummary | null>(null);
  const [serverLoading, setServerLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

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
      setServerError(null);

      if (!serverId) {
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
  }, [serverId]);

  const isServerOwner = Boolean(
    user?.id &&
    server &&
    server.id === serverId &&
    server.owner_user_id === user.id,
  );

  const isDashboard = location.pathname === "/dashboard";
  const isAccountSettings = location.pathname === "/account/settings";
  const isPlayersPage = location.pathname.endsWith("/players");
  const isPaymentsPage = location.pathname.endsWith("/payments");
  const isTransactionsPage = location.pathname.endsWith("/transactions");
  const isExpensesPage = location.pathname.endsWith("/expenses");
  const isReportsPage = location.pathname.endsWith("/reports");
  const isJoinRequestsPage = location.pathname.endsWith("/join-requests");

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

  const isOwnerOnlyPage =
    Boolean(serverId) &&
    (isPlayersPage ||
      isJoinRequestsPage ||
      isPaymentsPage ||
      isTransactionsPage ||
      isExpensesPage ||
      isReportsPage);

  const title = isDashboard
    ? "Personal workspace"
    : isAccountSettings
      ? "Account settings"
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
                : server?.name || "Server workspace";

  const subtitle = isDashboard
    ? "Manage your Minecraft communities"
    : isAccountSettings
      ? "Manage your personal account"
      : isPlayersPage ||
          isPaymentsPage ||
          isTransactionsPage ||
          isExpensesPage ||
          isReportsPage ||
          isJoinRequestsPage
        ? server?.name || "Server management"
        : "Server overview";

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100">
      <AppSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isServerOwner={isServerOwner}
        showJoinRequestsNotification={showJoinRequestsNotification}
        showPaymentsNotification={showPaymentsNotification}
      />

      <div className="min-w-0 flex-1">
        <AppHeader
          title={title}
          subtitle={subtitle}
          onMenuClick={() => setSidebarOpen(true)}
        />

        {isOwnerOnlyPage && serverLoading ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="text-sm text-zinc-400">
              Verifying server access...
            </div>
          </div>
        ) : isOwnerOnlyPage && serverError ? (
          <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-5 py-12">
            <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center">
              <h2 className="text-lg font-semibold text-white">
                Unable to verify access
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {serverError}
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
        ) : isOwnerOnlyPage && !isServerOwner ? (
          <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-5 py-12">
            <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/10 text-amber-400">
                <span className="text-xl font-semibold">!</span>
              </div>

              <h2 className="text-lg font-semibold text-white">
                Owner access required
              </h2>

              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Only the server owner can access this page.
              </p>
            </div>
          </div>
        ) : isAccountSettings ? (
          <main className="w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <Outlet />
          </main>
        ) : (
          <Outlet />
        )}
      </div>
    </div>
  );
}
