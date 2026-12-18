
import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useOutletContext,
  useParams,
} from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { UserPlus, Users, X } from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../utils/supabase";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import PageError from "../../components/ui/PageError";
import Skeleton from "../../components/ui/Skeleton";
import { showError, showSuccess } from "../../utils/toast";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock";

import StaffOverview from "./components/StaffOverview";
import RolesPermissions from "./components/RolesPermissions";
import StaffMembers from "./components/StaffMembers";
import { useStaff } from "./hooks/useStaff";
import { useStaffRoles } from "./hooks/useStaffRoles";
import {
  useStaffInvitations,
  type StaffInvitation,
} from "./hooks/useStaffInvitations";
import { useStaffAccountSearch } from "./hooks/useStaffAccountSearch";
import type { ServerRole, StaffMember, Permission } from "./types";

const buttonClassName =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50";

const inputClassName =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-400/20";

type Confirmation =
  | { type: "remove-staff"; member: StaffMember }
  | { type: "cancel-invitation"; invitation: StaffInvitation }
  | null;

type StaffServer = {
  id: string;
  name: string;
};

type ServerOutletContext = {
  can: (permission: string) => boolean;
};

function StaffPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
      <div className="space-y-5 border-b border-zinc-800 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-8 w-40 sm:h-9 sm:w-48" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <Skeleton className="h-10 w-32 shrink-0 rounded-lg" />
        </div>
      </div>

      <section>
        <Skeleton className="mb-4 h-4 w-32" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-9 w-9 rounded-lg" />
              </div>
              <Skeleton className="mt-4 h-8 w-14" />
              <Skeleton className="mt-3 h-3 w-40 max-w-full" />
            </div>
          ))}
        </div>

        <div className="mt-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
            <div className="divide-y divide-zinc-800/70">
              {Array.from({ length: 2 }).map((_, index) => (
                <div
                  key={index}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-32 max-w-full" />
                    <Skeleton className="h-3 w-40 max-w-full" />
                    <Skeleton className="h-3 w-28 max-w-full" />
                  </div>
                  <Skeleton className="h-10 w-full rounded-lg sm:w-36" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
          <Skeleton className="h-10 w-40 rounded-lg" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="flex min-w-0 flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-28 max-w-full" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <div className="mt-4 min-h-10 flex-1 space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-zinc-800 pt-3">
                <Skeleton className="h-10 flex-1 rounded-lg" />
                <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg sm:max-w-xs" />
        </div>
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="divide-y divide-zinc-800/70">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-32 max-w-full" />
                    <Skeleton className="h-3 w-28 max-w-full" />
                    <Skeleton className="h-3 w-44 max-w-full" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <Skeleton className="h-10 w-32 rounded-lg" />
                  <Skeleton className="h-10 w-20 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function StaffPage() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const { can } = useOutletContext<ServerOutletContext>();

  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedInvitationRoleId, setSelectedInvitationRoleId] = useState("");

  const [showRoleForm, setShowRoleForm] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [loadingRolePermissions, setLoadingRolePermissions] = useState(false);

  const [confirmation, setConfirmation] = useState<Confirmation>(null);
  const [confirmationBusy, setConfirmationBusy] = useState(false);

  useBodyScrollLock(showAddForm || confirmation !== null);

  const serverQuery = useQuery({
    queryKey: ["staff-page-server", serverId, user?.id],
    enabled: Boolean(serverId && user?.id),
    queryFn: async () => {
      if (!serverId || !user?.id) {
        throw new Error("The server could not be identified.");
      }

      const { data, error } = await supabase
        .from("servers")
        .select("id, name, owner_user_id")
        .eq("id", serverId)
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("This server is unavailable.");

      return {
        server: {
          id: data.id,
          name: data.name,
        } satisfies StaffServer,
        isOwner: data.owner_user_id === user.id,
      };
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const server = serverQuery.data?.server ?? null;
  const isOwner = serverQuery.data?.isOwner ?? false;
  const checkingOwnership = serverQuery.isLoading;
  const pageLoading = serverQuery.isLoading;

  const canViewStaff =
    isOwner || can("staff.view") || can("staff.manage");

  const canManageStaff = isOwner || can("staff.manage");

  const pageError =
    !serverId || !user?.id
      ? "The server could not be identified."
      : (serverQuery.error?.message ?? null);

  const staffHook = useStaff({
    serverId,
    enabled: !checkingOwnership && Boolean(server) && canViewStaff,
  });

  const rolesHook = useStaffRoles({
    serverId,
    enabled: !checkingOwnership && Boolean(server) && canManageStaff,
  });

  const invitationsHook = useStaffInvitations({
    serverId,
    userId: user?.id,
    enabled: !checkingOwnership && Boolean(server) && canManageStaff,
  });

  const accountSearch = useStaffAccountSearch({
    serverId,
    enabled:
      !checkingOwnership &&
      Boolean(server) &&
      canManageStaff &&
      showAddForm,
  });

  const filteredStaff = useMemo(() => {
    const query = search.trim().toLowerCase();

    return staffHook.staff.filter((member) =>
      member.username.toLowerCase().includes(query),
    );
  }, [staffHook.staff, search]);

  const groupedPermissions = useMemo(
    () =>
      rolesHook.permissions.reduce<Record<string, Permission[]>>(
        (groups, permission) => {
          const category = permission.category || "Other";
          groups[category] ??= [];
          groups[category].push(permission);
          return groups;
        },
        {},
      ),
    [rolesHook.permissions],
  );

  const error = staffHook.error || rolesHook.error || invitationsHook.error;

  const actionError =
    staffHook.actionError ||
    rolesHook.actionError ||
    invitationsHook.actionError;

  const successMessage =
    invitationsHook.successMessage ||
    staffHook.successMessage ||
    rolesHook.successMessage;

  function clearMessages() {
    staffHook.clearMessages();
    rolesHook.clearMessages();
    invitationsHook.clearMessages();
  }

  useEffect(() => {
    if (!successMessage) return;

    showSuccess("Staff updated", successMessage);
    clearMessages();
  }, [successMessage]);

  useEffect(() => {
    if (!actionError) return;

    if (showAddForm && invitationsHook.actionError === actionError) {
      return;
    }

    showError("Staff action failed", actionError);
    clearMessages();
  }, [actionError, showAddForm]);

  function resetRoleForm() {
    setShowRoleForm(false);
    setEditingRoleId(null);
    setRoleName("");
    setRoleDescription("");
    setSelectedPermissions([]);
    setLoadingRolePermissions(false);
  }

  async function openRoleEditor(role: ServerRole) {
    if (!isOwner) return;

    clearMessages();
    setEditingRoleId(role.id);
    setRoleName(role.name);
    setRoleDescription(role.description ?? "");
    setSelectedPermissions([]);
    setShowRoleForm(true);
    setLoadingRolePermissions(true);

    const permissionKeys = await rolesHook.loadRolePermissions(role.id);

    setLoadingRolePermissions(false);

    if (permissionKeys !== null) {
      setSelectedPermissions(permissionKeys);
    }
  }

  function openCreateRoleForm() {
    if (!isOwner) return;

    clearMessages();
    setEditingRoleId(null);
    setRoleName("");
    setRoleDescription("");
    setSelectedPermissions([]);
    setShowRoleForm(true);
  }

  function togglePermission(permissionKey: string) {
    if (!isOwner) return;

    setSelectedPermissions((current) =>
      current.includes(permissionKey)
        ? current.filter((key) => key !== permissionKey)
        : [...current, permissionKey],
    );
  }

  async function handleSendInvitation() {
    if (!canManageStaff || !accountSearch.accountResult) return;

    if (!selectedInvitationRoleId) {
      invitationsHook.setActionError("Choose a role first.");
      return;
    }

    const sent = await invitationsHook.sendInvitation(
      accountSearch.accountResult.user_id,
      selectedInvitationRoleId,
    );

    if (sent) {
      accountSearch.clearAccountSearch();
      setSelectedInvitationRoleId("");
      setShowAddForm(false);
    }
  }

  async function handleSaveRole() {
    if (!isOwner) return;

    const trimmedName = roleName.trim();
    const trimmedDescription = roleDescription.trim();

    if (trimmedName.length < 2 || trimmedName.length > 40) {
      rolesHook.setActionError(
        "Role name must be between 2 and 40 characters.",
      );
      return;
    }

    if (trimmedDescription.length > 500) {
      rolesHook.setActionError(
        "Role description cannot exceed 500 characters.",
      );
      return;
    }

    const saved = await rolesHook.saveRole({
      roleId: editingRoleId ?? undefined,
      name: trimmedName,
      description: trimmedDescription,
      permissionKeys: selectedPermissions,
    });

    if (saved) resetRoleForm();
  }

  async function handleDeleteRole(role: ServerRole): Promise<boolean> {
    if (!isOwner || role.is_system) return false;

    const deleted = await rolesHook.deleteRole(role.id);

    if (deleted && editingRoleId === role.id) {
      resetRoleForm();
    }

    return deleted;
  }

  async function handleChangeRole(member: StaffMember, roleId: string) {
    if (!canManageStaff || !roleId || roleId === member.role_id) return;

    await staffHook.changeStaffRole(member.staff_user_id, roleId);
  }

  async function handleRemoveStaff(member: StaffMember): Promise<boolean> {
    if (!canManageStaff) return false;

    return staffHook.removeStaff(member.staff_user_id);
  }

  async function handleCancelInvitation(
    invitationId: string,
  ): Promise<boolean> {
    if (!canManageStaff) return false;

    return invitationsHook.cancelInvitation(invitationId);
  }

  function handleToggleAddForm() {
    if (!canManageStaff || invitationsHook.sending) return;

    clearMessages();

    if (showAddForm) {
      accountSearch.clearAccountSearch();
      setSelectedInvitationRoleId("");
    }

    setShowAddForm((current) => !current);
  }

  async function handleConfirmAction() {
    if (!confirmation || confirmationBusy) return;

    setConfirmationBusy(true);

    try {
      let succeeded = false;

      if (confirmation.type === "remove-staff") {
        succeeded = await handleRemoveStaff(confirmation.member);
      } else if (confirmation.type === "cancel-invitation") {
        succeeded = await handleCancelInvitation(
          confirmation.invitation.invitation_id,
        );
      }

      if (succeeded) setConfirmation(null);
    } catch {
      // Keep the dialog open if the action fails.
    } finally {
      setConfirmationBusy(false);
    }
  }

  if (pageLoading) {
    return <StaffPageSkeleton />;
  }

  if (pageError && !server) {
    return (
      <PageError
        title="Unable to load staff"
        description={pageError}
        serverId={serverId}
      />
    );
  }

  if (!server) {
    return (
      <PageError
        title="Unable to open staff"
        description="This server is unavailable."
        serverId={serverId}
      />
    );
  }

  if (!canViewStaff) {
    return (
      <PageError
        title="Permission required"
        description="Your assigned staff role does not have permission to view staff."
        serverId={serverId}
      />
    );
  }

  return (
    <>
      <div className={NARROW_PAGE_CLASS_NAME}>
        <div className="space-y-5">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
          >
            <Link
              to={`/servers/${server.id}`}
              className="max-w-[220px] truncate transition hover:text-zinc-300"
            >
              {server.name}
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-zinc-300">
              Staff
            </span>
          </nav>

          <div className="flex flex-col gap-5 border-b border-zinc-800 pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Users
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-emerald-400"
                />
                <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                  Staff management
                </h1>
              </div>
              <p className="mt-2 text-sm leading-7 text-zinc-400">
                Manage staff members, assigned roles, and invitations for{" "}
                {server.name}.
              </p>
            </div>

            {canManageStaff && (
              <button
                type="button"
                onClick={handleToggleAddForm}
                disabled={invitationsHook.sending}
                className={`${buttonClassName} shrink-0 bg-emerald-400 font-semibold text-zinc-950 hover:bg-emerald-300`}
              >
                {showAddForm ? <X size={17} /> : <UserPlus size={17} />}
                {showAddForm ? "Close" : "Invite staff"}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/20 bg-red-500/5 p-4"
          >
            <h2 className="text-sm font-semibold text-red-400">
              Unable to load staff information
            </h2>
            <p className="mt-1 text-sm leading-6 text-zinc-400">{error}</p>
          </div>
        )}

        <StaffOverview
          staffCount={staffHook.staff.length}
          rolesCount={rolesHook.roles.length}
          loading={staffHook.loading}
          rolesLoading={rolesHook.rolesLoading}
          isOwner={isOwner}
          canManageStaff={canManageStaff}
          invitations={invitationsHook.invitations}
          invitationsLoading={invitationsHook.loading}
          cancellingInvitationId={invitationsHook.cancellingInvitationId}
          onCancelInvitation={(invitation) => {
            clearMessages();
            setConfirmation({
              type: "cancel-invitation",
              invitation,
            });
          }}
        />

        {isOwner && (
          <RolesPermissions
            roles={rolesHook.roles}
            permissions={rolesHook.permissions}
            groupedPermissions={groupedPermissions}
            rolesLoading={rolesHook.rolesLoading}
            permissionsLoading={rolesHook.permissionsLoading}
            savingRole={rolesHook.savingRole}
            deletingRoleId={rolesHook.deletingRoleId}
            editingRoleId={editingRoleId}
            showRoleForm={showRoleForm}
            roleName={roleName}
            roleDescription={roleDescription}
            selectedPermissions={selectedPermissions}
            loadingRolePermissions={loadingRolePermissions}
            onOpenCreateRole={openCreateRoleForm}
            onOpenRoleEditor={(role) => void openRoleEditor(role)}
            onResetRoleForm={resetRoleForm}
            onRoleNameChange={setRoleName}
            onRoleDescriptionChange={setRoleDescription}
            onTogglePermission={togglePermission}
            onSaveRole={() => void handleSaveRole()}
            onDeleteRole={handleDeleteRole}
          />
        )}

        <StaffMembers
          staff={staffHook.staff}
          filteredStaff={filteredStaff}
          roles={rolesHook.roles}
          canManageStaff={canManageStaff}
          loading={staffHook.loading}
          checkingOwnership={checkingOwnership}
          error={staffHook.error}
          search={search}
          changingRoleId={staffHook.changingRoleId}
          removingUserId={staffHook.removingUserId}
          onSearchChange={setSearch}
          onChangeRole={(member, roleId) =>
            void handleChangeRole(member, roleId)
          }
          onRequestRemove={(member) => {
            clearMessages();
            setConfirmation({ type: "remove-staff", member });
          }}
        />
      </div>

      {showAddForm && canManageStaff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !invitationsHook.sending
            ) {
              handleToggleAddForm();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-staff-title"
            aria-describedby="invite-staff-description"
            className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-800 p-5 sm:p-6">
              <div className="flex min-w-0 items-start gap-3">
                <div
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400"
                >
                  <UserPlus size={19} />
                </div>
                <div className="min-w-0">
                  <h2
                    id="invite-staff-title"
                    className="text-lg font-semibold text-zinc-100"
                  >
                    Invite a staff member
                  </h2>
                  <p
                    id="invite-staff-description"
                    className="mt-1 text-sm leading-relaxed text-zinc-400"
                  >
                    Search for an existing ServersCraft account. They must
                    accept the invitation before receiving staff access.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleAddForm}
                disabled={invitationsHook.sending}
                aria-label="Close invite staff dialog"
                className="shrink-0 rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
              <input
                type="text"
                value={accountSearch.accountQuery}
                onChange={(event) =>
                  accountSearch.setAccountQuery(event.target.value)
                }
                maxLength={20}
                autoComplete="off"
                spellCheck={false}
                placeholder="Type a username to search..."
                aria-label="Search for a ServersCraft account"
                className={inputClassName}
                autoFocus
              />

              <div className="min-h-6 text-sm">
                {accountSearch.searching ? (
                  <p className="text-zinc-400">Searching accounts...</p>
                ) : accountSearch.accountSearchError ? (
                  <p role="alert" className="text-red-300">
                    {accountSearch.accountSearchError}
                  </p>
                ) : accountSearch.accountSearchComplete &&
                  accountSearch.accountResults.length === 0 ? (
                  <p className="text-zinc-400">
                    No matching registered account was found.
                  </p>
                ) : accountSearch.accountResults.length > 0 ? (
                  <p className="text-zinc-400">
                    {accountSearch.accountResults.length} matching{" "}
                    {accountSearch.accountResults.length === 1
                      ? "account"
                      : "accounts"}{" "}
                    found. Select the correct account below.
                  </p>
                ) : accountSearch.accountQuery.trim().length === 0 ? (
                  <p className="text-zinc-500">
                    Search starts automatically after you stop typing.
                  </p>
                ) : null}
              </div>

              {accountSearch.accountResults.length > 0 && (
                <div className="max-h-52 divide-y divide-zinc-800 overflow-y-auto overscroll-contain rounded-xl border border-zinc-800">
                  {accountSearch.accountResults.map((account) => {
                    const selected =
                      accountSearch.accountResult?.user_id === account.user_id;

                    return (
                      <button
                        key={account.user_id}
                        type="button"
                        onClick={() => accountSearch.setAccountResult(account)}
                        aria-pressed={selected}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400/50 ${selected
                            ? "bg-emerald-400/10"
                            : "bg-zinc-950/50 hover:bg-zinc-800/70"
                          }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-zinc-100">
                            {account.username}
                          </span>
                          <span className="mt-1 block text-xs text-zinc-500">
                            Matching username · linked ServersCraft account
                          </span>
                        </span>
                        <span
                          className={`shrink-0 text-xs font-medium ${selected ? "text-emerald-300" : "text-zinc-400"
                            }`}
                        >
                          {selected ? "✓ Selected" : "Select"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {accountSearch.accountResult && (
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-emerald-400">
                    Selected account
                  </p>
                  <p className="mt-1 font-semibold text-zinc-100">
                    {accountSearch.accountResult.username}
                  </p>

                  <label className="mt-4 block">
                    <span className="mb-2 block text-sm font-medium text-zinc-300">
                      Assign role
                    </span>
                    <select
                      value={selectedInvitationRoleId}
                      onChange={(event) =>
                        setSelectedInvitationRoleId(event.target.value)
                      }
                      disabled={
                        rolesHook.rolesLoading ||
                        rolesHook.roles.length === 0 ||
                        invitationsHook.sending
                      }
                      aria-label="Select invitation role"
                      className={`${inputClassName} disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <option value="">Select role</option>
                      {rolesHook.roles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              {invitationsHook.actionError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2.5 text-sm text-red-300"
                >
                  {invitationsHook.actionError}
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-zinc-800 p-5 sm:flex-row sm:justify-end sm:p-6">
              <button
                type="button"
                onClick={handleToggleAddForm}
                disabled={invitationsHook.sending}
                className={`${buttonClassName} border border-zinc-700 bg-zinc-900/50 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSendInvitation()}
                disabled={
                  invitationsHook.sending ||
                  !selectedInvitationRoleId ||
                  !accountSearch.accountResult
                }
                className={`${buttonClassName} bg-emerald-400 font-semibold text-zinc-950 hover:bg-emerald-300`}
              >
                {invitationsHook.sending
                  ? "Sending invitation..."
                  : "Send invitation"}
              </button>
            </div>
          </section>
        </div>
      )}

      {confirmation && (
        <ConfirmDialog
          title={
            confirmation.type === "remove-staff"
              ? "Remove staff member?"
              : "Cancel staff invitation?"
          }
          description={
            confirmation.type === "remove-staff"
              ? `Are you sure you want to remove ${confirmation.member.username} from staff? Their player membership and data will remain unchanged.`
              : `Are you sure you want to cancel the invitation sent to ${confirmation.invitation.username}?`
          }
          confirmLabel={
            confirmation.type === "remove-staff"
              ? "Remove staff"
              : "Cancel invitation"
          }
          cancelLabel="Keep"
          busy={confirmationBusy}
          variant="danger"
          onCancel={() => {
            if (!confirmationBusy) setConfirmation(null);
          }}
          onConfirm={() => void handleConfirmAction()}
        />
      )}
    </>
  );
}
