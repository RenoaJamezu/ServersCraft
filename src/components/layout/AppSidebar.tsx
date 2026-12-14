
import {
  ArrowLeft,
  ArrowLeftRight,
  Blocks,
  ChartNoAxesCombined,
  ClipboardList,
  Compass,
  CreditCard,
  FileClock,
  History,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { NavLink, useParams } from "react-router-dom";

import { useAuth } from "../../contexts/AuthContext";
import { IconButton } from "../ui";

type AppSidebarProps = {
  open: boolean;
  onClose: () => void;
  isServerOwner: boolean;
  isPlatformAdmin?: boolean;
  hasPlayerMembership?: boolean;
  permissions?: string[];
  showJoinRequestsNotification?: boolean;
  showPaymentsNotification?: boolean;
};

const activeLinkClass = "bg-emerald-400/10 font-medium text-emerald-400";

const inactiveLinkClass =
  "text-zinc-400 transition hover:bg-zinc-900 hover:text-white";

export default function AppSidebar({
  open,
  onClose,
  isServerOwner,
  isPlatformAdmin = false,
  hasPlayerMembership = false,
  permissions = [],
  showJoinRequestsNotification = false,
  showPaymentsNotification = false,
}: AppSidebarProps) {
  const { serverId } = useParams<{ serverId: string }>();
  const { user, username: profileUsername, signOut } = useAuth();

  const username = profileUsername || user?.email?.split("@")[0] || "Account";

  const isServerWorkspace = Boolean(serverId);

  const hasManagementAccess = isServerOwner || permissions.length > 0;

  const can = (permission: string) =>
    isServerOwner ||
    (permission === "server.settings.view" && isPlatformAdmin) ||
    permissions.includes(permission);

  const hasConfigurationAccess =
    can("audit_logs.view") ||
    can("staff.view") ||
    can("server.settings.view");

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      console.error("Unable to sign out:", error);
    }
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
      isActive ? activeLinkClass : inactiveLinkClass
    }`;

  const notificationLinkClass = ({ isActive }: { isActive: boolean }) =>
    `${linkClass({ isActive })} justify-between`;

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-800 bg-zinc-950 transition-transform duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-800 px-5">
          <NavLink
            to="/dashboard"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
              <Blocks size={20} />
            </div>

            <span className="text-lg font-semibold tracking-tight text-white">
              Servers<span className="text-emerald-400">Craft</span>
            </span>
          </NavLink>

          <IconButton
            icon={<X size={18} />}
            label="Close navigation"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="lg:hidden"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          {isServerWorkspace && serverId ? (
            <>
              <NavLink
                to="/dashboard"
                onClick={onClose}
                className="mb-6 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
              >
                <ArrowLeft size={17} />
                Back to Dashboard
              </NavLink>

              <nav className="space-y-1">
                <NavLink
                  to={`/servers/${serverId}`}
                  end
                  onClick={onClose}
                  className={linkClass}
                >
                  <LayoutDashboard size={18} />
                  Overview
                </NavLink>
              </nav>

              {hasPlayerMembership && (
                <>
                  <div className="my-6 border-t border-zinc-800" />

                  <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Player
                  </p>

                  <nav className="space-y-1">
                    <NavLink
                      to={`/servers/${serverId}/membership`}
                      onClick={onClose}
                      className={linkClass}
                    >
                      <CreditCard size={18} />
                      Membership
                    </NavLink>

                    <NavLink
                      to={`/servers/${serverId}/available-offers`}
                      onClick={onClose}
                      className={linkClass}
                    >
                      <Store size={18} />
                      Available Offers
                    </NavLink>

                    <NavLink
                      to={`/servers/${serverId}/purchases`}
                      onClick={onClose}
                      className={linkClass}
                    >
                      <ShoppingBag size={18} />
                      My Purchases
                    </NavLink>

                    <NavLink
                      to={`/servers/${serverId}/payment-history`}
                      onClick={onClose}
                      className={linkClass}
                    >
                      <History size={18} />
                      Payment History
                    </NavLink>
                  </nav>
                </>
              )}

              {hasManagementAccess && (
                <>
                  <div className="my-6 border-t border-zinc-800" />

                  <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Server Management
                  </p>

                  <nav className="space-y-1">
                    {can("players.view") && (
                      <NavLink
                        to={`/servers/${serverId}/players`}
                        onClick={onClose}
                        className={linkClass}
                      >
                        <Users size={18} />
                        Players
                      </NavLink>
                    )}

                    {can("membership_administration.view") && (
                      <NavLink
                        to={`/servers/${serverId}/memberships`}
                        onClick={onClose}
                        className={linkClass}
                      >
                        <CreditCard size={18} />
                        Membership Administration
                      </NavLink>
                    )}

                    {can("join_requests.view") && (
                      <NavLink
                        to={`/servers/${serverId}/join-requests`}
                        onClick={onClose}
                        className={notificationLinkClass}
                      >
                        <span className="flex items-center gap-3">
                          <ClipboardList size={18} />
                          Join Requests
                        </span>

                        {showJoinRequestsNotification && (
                          <span
                            role="img"
                            aria-label="New join requests"
                            className="h-2 w-2 shrink-0 rounded-full bg-red-500"
                          />
                        )}
                      </NavLink>
                    )}

                    {can("payments.view") && (
                      <NavLink
                        to={`/servers/${serverId}/payments`}
                        onClick={onClose}
                        className={notificationLinkClass}
                      >
                        <span className="flex items-center gap-3">
                          <Wallet size={18} />
                          Payments
                        </span>

                        {showPaymentsNotification && (
                          <span
                            role="img"
                            aria-label="New payment submissions"
                            className="h-2 w-2 shrink-0 rounded-full bg-red-500"
                          />
                        )}
                      </NavLink>
                    )}

                    {(can("income.view") || can("payments.view")) && (
                      <NavLink
                        to={`/servers/${serverId}/transactions`}
                        onClick={onClose}
                        className={linkClass}
                      >
                        <ArrowLeftRight size={18} />
                        Transactions
                      </NavLink>
                    )}

                    {can("expenses.view") && (
                      <NavLink
                        to={`/servers/${serverId}/expenses`}
                        onClick={onClose}
                        className={linkClass}
                      >
                        <Receipt size={18} />
                        Expenses
                      </NavLink>
                    )}

                    {can("reports.view") && (
                      <NavLink
                        to={`/servers/${serverId}/reports`}
                        onClick={onClose}
                        className={linkClass}
                      >
                        <ChartNoAxesCombined size={18} />
                        Reports
                      </NavLink>
                    )}

                    {can("offers.view") && (
                      <NavLink
                        to={`/servers/${serverId}/offers`}
                        onClick={onClose}
                        className={linkClass}
                      >
                        <Package size={18} />
                        Offers
                      </NavLink>
                    )}
                  </nav>
                </>
              )}

              {hasConfigurationAccess && (
                <>
                  <div
                    className={`border-t border-zinc-800 ${
                      hasManagementAccess ? "my-6" : "mb-6"
                    }`}
                  />

                  <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Configuration
                  </p>

                  <nav className="space-y-1">
                    {can("audit_logs.view") && (
                      <NavLink
                        to={`/servers/${serverId}/audit-logs`}
                        onClick={onClose}
                        className={linkClass}
                      >
                        <FileClock size={18} />
                        Audit Logs
                      </NavLink>
                    )}

                    {can("staff.view") && (
                      <NavLink
                        to={`/servers/${serverId}/staff`}
                        onClick={onClose}
                        className={linkClass}
                      >
                        <Shield size={18} />
                        Staff
                      </NavLink>
                    )}

                    {can("server.settings.view") && (
                      <NavLink
                        to={`/servers/${serverId}/settings`}
                        onClick={onClose}
                        className={linkClass}
                      >
                        <Settings size={18} />
                        Server settings
                      </NavLink>
                    )}
                  </nav>
                </>
              )}
            </>
          ) : (
            <>
              <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Personal workspace
              </p>

              <nav className="space-y-1">
                <NavLink
                  to="/dashboard"
                  end
                  onClick={onClose}
                  className={linkClass}
                >
                  <LayoutDashboard size={18} />
                  Overview
                </NavLink>

                <NavLink to="/discover" onClick={onClose} className={linkClass}>
                  <Compass size={18} />
                  Discover Servers
                </NavLink>
              </nav>

              <div className="my-6 border-t border-zinc-800" />

              <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Account
              </p>

              <nav className="space-y-1">
                <NavLink
                  to="/account/settings"
                  onClick={onClose}
                  className={linkClass}
                >
                  <UserRound size={18} />
                  Account Settings
                </NavLink>
              </nav>
            </>
          )}
        </div>

        <div className="shrink-0 border-t border-zinc-800 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-zinc-900/70 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-400/10 text-sm font-semibold text-emerald-400">
              {username.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-200">
                {username}
              </p>
              <p className="truncate text-xs text-zinc-500">Personal account</p>
            </div>

            <IconButton
              icon={<LogOut size={17} />}
              label="Log out"
              variant="ghost"
              size="sm"
              onClick={() => void handleSignOut()}
            />
          </div>
        </div>
      </aside>
    </>
  );
}
