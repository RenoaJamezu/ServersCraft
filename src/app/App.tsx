import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";

import { AuthProvider } from "../contexts/AuthContext";
import { ThemeProvider, useTheme } from "../contexts/ThemeContext";
import ProtectedRoute from "./ProtectedRoute";
import GuestRoute from "./GuestRoute";
import LandingRoute from "./LandingRoute";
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

const PublicServerPage = lazy(
  () => import("../features/discovery/PublicServerPage"),
);

const DashboardPage = lazy(() => import("../features/dashboard/DashboardPage"));
const AccountSettingsPage = lazy(
  () => import("../features/account/AccountSettingsPage"),
);
const DiscoverServersPage = lazy(
  () => import("../features/discovery/DiscoverServersPage"),
);

const ServerWorkspacePage = lazy(
  () => import("../features/servers/ServerWorkspacePage"),
);
const ServerSettingsPage = lazy(
  () => import("../features/servers/ServerSettingsPage"),
);

const MembershipPage = lazy(
  () => import("../features/membership/MembershipPage"),
);
const AvailableOffersPage = lazy(
  () => import("../features/membership/AvailableOffersPage"),
);
const MyPurchasesPage = lazy(
  () => import("../features/membership/MyPurchasesPage"),
);
const PaymentHistoryPage = lazy(
  () => import("../features/membership/PaymentHistoryPage"),
);

const MembershipAdministrationPage = lazy(
  () => import("../features/membership/MembershipAdministrationPage"),
);
const PlayersPage = lazy(() => import("../features/players/PlayersPage"));
const JoinRequestsPage = lazy(
  () => import("../features/join-requests/JoinRequestsPage"),
);
const PaymentsPage = lazy(() => import("../features/payments/PaymentsPage"));
const OffersPage = lazy(() => import("../features/offers/OffersPage"));
const TransactionsPage = lazy(
  () => import("../features/transactions/TransactionsPage"),
);
const ExpensesPage = lazy(() => import("../features/expenses/ExpensesPage"));
const ReportsPage = lazy(() => import("../features/reports/ReportsPage"));
const StaffPage = lazy(() => import("../features/staff/StaffPage"));
const AuditLogsPage = lazy(
  () => import("../features/audit-logs/AuditLogsPage"),
);
const ForgotPasswordPage = lazy(
  () => import("../features/auth/ForgotPasswordPage"),
);

const ResetPasswordPage = lazy(
  () => import("../features/auth/ResetPasswordPage"),
);

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950">
      <div className="text-sm text-zinc-400">Loading...</div>
    </div>
  );
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      position="top-right"
      theme={resolvedTheme}
      richColors
      closeButton
      duration={4000}
    />
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <ThemedToaster />

            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Password recovery routes - intentionally outside GuestRoute */}
                <Route
                  path="/forgot-password"
                  element={<ForgotPasswordPage />}
                />
                <Route
                  path="/reset-password"
                  element={<ResetPasswordPage />}
                />

                {/* Guest-only authentication routes */}
                <Route element={<GuestRoute />}>
                  <Route path="/login" element={<AuthPage />} />
                  <Route path="/register" element={<AuthPage />} />
                </Route>

                {/* Public shareable server pages */}
                <Route path="/s/:slug" element={<PublicServerPage />} />

                {/* Protected application routes */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route
                      path="account/settings"
                      element={<AccountSettingsPage />}
                    />
                    <Route path="discover" element={<DiscoverServersPage />} />
                  </Route>

                  <Route path="servers/:serverId" element={<AppLayout />}>
                    <Route index element={<ServerWorkspacePage />} />
                    <Route path="membership" element={<MembershipPage />} />
                    <Route
                      path="available-offers"
                      element={<AvailableOffersPage />}
                    />
                    <Route path="purchases" element={<MyPurchasesPage />} />
                    <Route
                      path="payment-history"
                      element={<PaymentHistoryPage />}
                    />
                    <Route
                      path="memberships"
                      element={<MembershipAdministrationPage />}
                    />
                    <Route path="players" element={<PlayersPage />} />
                    <Route
                      path="join-requests"
                      element={<JoinRequestsPage />}
                    />
                    <Route path="payments" element={<PaymentsPage />} />
                    <Route path="offers" element={<OffersPage />} />
                    <Route path="transactions" element={<TransactionsPage />} />
                    <Route path="expenses" element={<ExpensesPage />} />
                    <Route path="reports" element={<ReportsPage />} />
                    <Route path="staff" element={<StaffPage />} />
                    <Route path="audit-logs" element={<AuditLogsPage />} />
                    <Route path="settings" element={<ServerSettingsPage />} />
                  </Route>
                </Route>

                <Route path="/" element={<LandingRoute />} />
                <Route
                  path="*"
                  element={<Navigate to="/dashboard" replace />}
                />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
