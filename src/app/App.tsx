import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";

import { AuthProvider } from "../contexts/AuthContext";
import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../components/layout/AppLayout";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      retry: 1,
    },
  },
});

const AuthPage = lazy(() => import("../features/auth/AuthPage"));
const DashboardPage = lazy(() => import("../features/dashboard/DashboardPage"));
const AccountSettingsPage = lazy(
  () => import("../features/account/AccountSettingsPage"),
);
const ServerWorkspacePage = lazy(
  () => import("../features/servers/ServerWorkspacePage"),
);
const PlayersPage = lazy(() => import("../features/players/PlayersPage"));
const JoinRequestsPage = lazy(
  () => import("../features/join-requests/JoinRequestsPage"),
);
const DiscoverServersPage = lazy(
  () => import("../features/discovery/DiscoverServersPage"),
);
const MembershipPage = lazy(
  () => import("../features/membership/MembershipPage"),
);
const ServerSettingsPage = lazy(
  () => import("../features/servers/ServerSettingsPage"),
);
const PaymentsPage = lazy(() => import("../features/payments/PaymentsPage"));
const TransactionsPage = lazy(
  () => import("../features/transactions/TransactionsPage"),
);
const ExpensesPage = lazy(() => import("../features/expenses/ExpensesPage"));
const ReportsPage = lazy(() => import("../features/reports/ReportsPage"));
const StaffPage = lazy(() => import("../features/staff/StaffPage"));

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950">
      <div className="text-sm text-zinc-400">Loading...</div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Toaster
            position="top-right"
            theme="dark"
            richColors
            closeButton
            duration={4000}
          />

          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<AuthPage />} />
              <Route path="/register" element={<AuthPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route
                    path="/account/settings"
                    element={<AccountSettingsPage />}
                  />
                  <Route path="/discover" element={<DiscoverServersPage />} />
                  <Route
                    path="/servers/:serverId"
                    element={<ServerWorkspacePage />}
                  />
                  <Route
                    path="/servers/:serverId/membership"
                    element={<MembershipPage />}
                  />
                  <Route
                    path="/servers/:serverId/players"
                    element={<PlayersPage />}
                  />
                  <Route
                    path="/servers/:serverId/join-requests"
                    element={<JoinRequestsPage />}
                  />
                  <Route
                    path="/servers/:serverId/payments"
                    element={<PaymentsPage />}
                  />
                  <Route
                    path="/servers/:serverId/transactions"
                    element={<TransactionsPage />}
                  />
                  <Route
                    path="/servers/:serverId/expenses"
                    element={<ExpensesPage />}
                  />
                  <Route
                    path="/servers/:serverId/reports"
                    element={<ReportsPage />}
                  />
                  <Route
                    path="/servers/:serverId/staff"
                    element={<StaffPage />}
                  />
                  <Route
                    path="/servers/:serverId/settings"
                    element={<ServerSettingsPage />}
                  />
                </Route>
              </Route>

              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </QueryClientProvider>
    </AuthProvider>
  );
}
