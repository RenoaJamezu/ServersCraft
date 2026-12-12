
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCheck,
  LoaderCircle,
  Plus,
  Search,
  Shield,
  Trash2,
  X,
} from "lucide-react";

import Skeleton from "../../../components/ui/Skeleton";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";
import type { Permission, ServerRole } from "../types";

type RolesPermissionsProps = {
  roles: ServerRole[];
  permissions: Permission[];
  groupedPermissions: Record<string, Permission[]>;
  rolesLoading: boolean;
  permissionsLoading: boolean;
  savingRole: boolean;
  deletingRoleId: string | null;
  editingRoleId: string | null;
  showRoleForm: boolean;
  roleName: string;
  roleDescription: string;
  selectedPermissions: string[];
  loadingRolePermissions: boolean;
  onOpenCreateRole: () => void;
  onOpenRoleEditor: (role: ServerRole) => void;
  onResetRoleForm: () => void;
  onRoleNameChange: (value: string) => void;
  onRoleDescriptionChange: (value: string) => void;
  onTogglePermission: (permissionKey: string) => void;
  onSaveRole: () => void;
  onDeleteRole: (role: ServerRole) => Promise<boolean>;
};

const inputClassName =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-400/20";

const buttonClassName =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50";

function RoleCardsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="flex min-w-0 flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
        >
          <div className="flex min-w-0 items-center gap-3">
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
  );
}

function PermissionListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
        >
          <Skeleton className="h-4 w-28" />

          <div className="grid gap-2 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, permissionIndex) => (
              <div
                key={permissionIndex}
                className="flex items-start gap-3 rounded-lg p-3"
              >
                <Skeleton className="mt-1 h-4 w-4 shrink-0 rounded-sm" />

                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-32 max-w-full" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RolesPermissions({
  roles,
  permissions,
  groupedPermissions,
  rolesLoading,
  permissionsLoading,
  savingRole,
  deletingRoleId,
  editingRoleId,
  showRoleForm,
  roleName,
  roleDescription,
  selectedPermissions,
  loadingRolePermissions,
  onOpenCreateRole,
  onOpenRoleEditor,
  onResetRoleForm,
  onRoleNameChange,
  onRoleDescriptionChange,
  onTogglePermission,
  onSaveRole,
  onDeleteRole,
}: RolesPermissionsProps) {
  const [roleToDelete, setRoleToDelete] = useState<ServerRole | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [permissionSearch, setPermissionSearch] = useState("");

  const dialogRef = useRef<HTMLElement>(null);
  const closeEditorRef = useRef(onResetRoleForm);
  const editorBusyRef = useRef(false);

  closeEditorRef.current = onResetRoleForm;
  editorBusyRef.current = savingRole || loadingRolePermissions;

  useBodyScrollLock(showRoleForm || roleToDelete !== null);

  const selectedRole = roles.find((role) => role.id === editingRoleId);

  const filteredGroups = useMemo(() => {
    const query = permissionSearch.trim().toLowerCase();

    return Object.entries(groupedPermissions)
      .map(([category, categoryPermissions]) => {
        const filtered = categoryPermissions.filter((permission) => {
          if (!query) return true;

          return [
            permission.label,
            permission.description,
            permission.permission_key,
            category,
          ]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(query));
        });

        return [category, filtered] as const;
      })
      .filter(([, categoryPermissions]) => categoryPermissions.length > 0);
  }, [groupedPermissions, permissionSearch]);

  const filteredPermissionCount = filteredGroups.reduce(
    (total, [, categoryPermissions]) => total + categoryPermissions.length,
    0,
  );

  useEffect(() => {
    if (!showRoleForm) return;

    const previousActiveElement = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;

    const focusableSelector = [
      "a[href]",
      "button:not([disabled])",
      "input:not([disabled])",
      "select:not([disabled])",
      "textarea:not([disabled])",
      '[tabindex]:not([tabindex="-1"])',
    ].join(",");

    const focusFirstElement = () => {
      const focusableElements =
        dialog?.querySelectorAll<HTMLElement>(focusableSelector);

      focusableElements?.[0]?.focus();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!editorBusyRef.current) {
          event.preventDefault();
          closeEditorRef.current();
        }

        return;
      }

      if (event.key !== "Tab" || !dialog) return;

      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(focusableSelector),
      );

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    focusFirstElement();
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousActiveElement?.focus();
    };
  }, [showRoleForm]);

  async function handleConfirmDelete() {
    if (!roleToDelete || deleting) return;

    setDeleting(true);

    try {
      const success = await onDeleteRole(roleToDelete);

      if (success) {
        setRoleToDelete(null);
      }
    } finally {
      setDeleting(false);
    }
  }

  function handleCloseEditor() {
    if (savingRole || loadingRolePermissions) return;

    setPermissionSearch("");
    onResetRoleForm();
  }

  function handleToggleCategory(categoryPermissions: Permission[]) {
    const keys = categoryPermissions.map(
      (permission) => permission.permission_key,
    );

    const allSelected = keys.every((key) =>
      selectedPermissions.includes(key),
    );

    keys.forEach((key) => {
      const isSelected = selectedPermissions.includes(key);

      if (allSelected && isSelected) {
        onTogglePermission(key);
      } else if (!allSelected && !isSelected) {
        onTogglePermission(key);
      }
    });
  }

  function handleClearPermissions() {
    selectedPermissions.forEach((key) => onTogglePermission(key));
  }

  function handleOpenCreateRole() {
    setPermissionSearch("");
    onOpenCreateRole();
  }

  function handleOpenRoleEditor(role: ServerRole) {
    setPermissionSearch("");
    onOpenRoleEditor(role);
  }

  return (
    <section
      aria-labelledby="roles-permissions-heading"
      className="space-y-5 border-t border-zinc-800 pt-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Shield size={17} aria-hidden="true" className="text-zinc-400" />
            <h2
              id="roles-permissions-heading"
              className="text-lg font-semibold text-zinc-100"
            >
              Roles and permissions
            </h2>
          </div>

          <p className="text-sm text-zinc-500">
            Configure staff roles and control what each role can access.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateRole}
          disabled={rolesLoading}
          className={`${buttonClassName} bg-emerald-400 font-semibold text-zinc-950 hover:bg-emerald-300`}
        >
          <Plus size={16} aria-hidden="true" />
          Create custom role
        </button>
      </div>

      {rolesLoading ? (
        <RoleCardsSkeleton />
      ) : roles.length === 0 ? (
        <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-900/20 px-5 text-center">
          <Shield size={25} aria-hidden="true" className="text-zinc-600" />
          <p className="mt-3 text-sm font-medium text-zinc-300">
            No roles found
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Create a custom role to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <article
              key={role.id}
              className="group flex min-w-0 flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition hover:border-zinc-700 hover:bg-zinc-900/70 sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/10 text-emerald-400"
                >
                  <Shield size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-zinc-100">
                    {role.name}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500">
                    {role.is_system ? "Built-in role" : "Custom role"}
                  </p>
                </div>
              </div>

              <p className="mt-4 min-h-10 flex-1 text-sm leading-relaxed text-zinc-400">
                {role.description || "No description provided."}
              </p>

              <div className="mt-4 flex items-center gap-2 border-t border-zinc-800 pt-3">
                <button
                  type="button"
                  onClick={() => handleOpenRoleEditor(role)}
                  className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-emerald-400/30 hover:bg-emerald-400/5 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
                >
                  Edit permissions
                </button>

                {!role.is_system && (
                  <button
                    type="button"
                    onClick={() => setRoleToDelete(role)}
                    disabled={
                      deletingRoleId === role.id || roleToDelete !== null
                    }
                    aria-label={`Delete ${role.name}`}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 text-zinc-500 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingRoleId === role.id ? (
                      <LoaderCircle
                        size={16}
                        aria-hidden="true"
                        className="animate-spin"
                      />
                    ) : (
                      <Trash2 size={16} aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {showRoleForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !savingRole &&
              !loadingRolePermissions
            ) {
              handleCloseEditor();
            }
          }}
        >
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-editor-title"
            tabIndex={-1}
            className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl outline-none"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-800 p-5 sm:p-6">
              <div className="flex min-w-0 items-start gap-3">
                <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400 sm:flex">
                  <Shield size={19} />
                </div>

                <div className="min-w-0">
                  <h3
                    id="role-editor-title"
                    className="text-lg font-semibold text-zinc-100"
                  >
                    {editingRoleId ? "Edit role" : "Create custom role"}
                  </h3>
                  <p className="mt-1 text-sm text-zinc-500">
                    Choose a name and configure the actions this role can
                    perform.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseEditor}
                disabled={savingRole || loadingRolePermissions}
                aria-label="Close role editor"
                className="shrink-0 rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:opacity-50"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain p-5 sm:p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="h-5 w-1 rounded-full bg-emerald-400" />
                  <h4 className="text-sm font-semibold text-zinc-100">
                    Role details
                  </h4>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-zinc-300">
                      Role name
                    </span>
                    <input
                      value={roleName}
                      onChange={(event) =>
                        onRoleNameChange(event.target.value)
                      }
                      maxLength={40}
                      placeholder="e.g. Community Manager"
                      disabled={Boolean(selectedRole?.is_system) || savingRole}
                      className={`${inputClassName} disabled:cursor-not-allowed disabled:opacity-60`}
                    />
                    {selectedRole?.is_system && (
                      <span className="mt-1.5 block text-xs text-zinc-500">
                        Built-in role names cannot be changed.
                      </span>
                    )}
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-zinc-300">
                      Description
                    </span>
                    <input
                      value={roleDescription}
                      onChange={(event) =>
                        onRoleDescriptionChange(event.target.value)
                      }
                      maxLength={500}
                      placeholder="Describe this role's responsibilities"
                      disabled={savingRole}
                      className={`${inputClassName} disabled:cursor-not-allowed disabled:opacity-60`}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="h-5 w-1 rounded-full bg-emerald-400" />
                      <h4 className="text-sm font-semibold text-zinc-100">
                        Permissions
                      </h4>
                    </div>
                    <p className="text-sm text-zinc-500">
                      Select the actions this role is allowed to perform.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold tabular-nums text-emerald-300">
                      {selectedPermissions.length} selected
                    </span>

                    {selectedPermissions.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearPermissions}
                        disabled={savingRole || loadingRolePermissions}
                        className="rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-50"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <Search
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                  />
                  <input
                    type="search"
                    value={permissionSearch}
                    onChange={(event) =>
                      setPermissionSearch(event.target.value)
                    }
                    placeholder="Search permissions..."
                    aria-label="Search permissions"
                    disabled={permissionsLoading || loadingRolePermissions}
                    className={`${inputClassName} pl-9 pr-10`}
                  />
                  {permissionSearch && (
                    <button
                      type="button"
                      onClick={() => setPermissionSearch("")}
                      aria-label="Clear permission search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {permissionsLoading || loadingRolePermissions ? (
                  <PermissionListSkeleton />
                ) : permissions.length === 0 ? (
                  <p className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">
                    No assignable permissions were found.
                  </p>
                ) : filteredPermissionCount === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-950/60 px-5 py-10 text-center">
                    <Search
                      size={22}
                      aria-hidden="true"
                      className="mx-auto text-zinc-600"
                    />
                    <p className="mt-3 text-sm font-medium text-zinc-300">
                      No matching permissions
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Try a different name, description, or permission key.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3 text-xs text-zinc-500">
                      <span>
                        Showing {filteredPermissionCount} of{" "}
                        {permissions.length} permissions
                      </span>
                      {permissionSearch && (
                        <button
                          type="button"
                          onClick={() => setPermissionSearch("")}
                          className="font-medium text-emerald-300 transition hover:text-emerald-200"
                        >
                          Show all
                        </button>
                      )}
                    </div>

                    {filteredGroups.map(
                      ([category, categoryPermissions]) => {
                        const selectedCount = categoryPermissions.filter(
                          (permission) =>
                            selectedPermissions.includes(
                              permission.permission_key,
                            ),
                        ).length;

                        const allSelected =
                          selectedCount === categoryPermissions.length;

                        return (
                          <section
                            key={category}
                            aria-label={`${category} permissions`}
                            className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/60"
                          >
                            <div className="flex flex-col gap-2 border-b border-zinc-800/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <h5 className="text-sm font-semibold capitalize text-zinc-200">
                                  {category.replaceAll("_", " ")}
                                </h5>
                                <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-400">
                                  {selectedCount}/{categoryPermissions.length}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleCategory(categoryPermissions)
                                }
                                disabled={savingRole}
                                className="inline-flex items-center gap-1.5 self-start rounded-md px-2 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-400/10 hover:text-emerald-200 disabled:opacity-50 sm:self-auto"
                              >
                                <CheckCheck size={14} aria-hidden="true" />
                                {allSelected ? "Deselect all" : "Select all"}
                              </button>
                            </div>

                            <div className="grid gap-2 p-2 sm:grid-cols-2">
                              {categoryPermissions.map((permission) => {
                                const checked = selectedPermissions.includes(
                                  permission.permission_key,
                                );

                                return (
                                  <label
                                    key={permission.permission_key}
                                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${checked
                                        ? "border-emerald-400/25 bg-emerald-400/[0.06]"
                                        : "border-transparent hover:border-zinc-800 hover:bg-zinc-900/70"
                                      } ${savingRole ? "cursor-not-allowed opacity-60" : ""}`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() =>
                                        onTogglePermission(
                                          permission.permission_key,
                                        )
                                      }
                                      disabled={savingRole}
                                      className="mt-1 h-4 w-4 shrink-0 accent-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
                                    />

                                    <span className="min-w-0 flex-1">
                                      <span className="block text-sm font-medium text-zinc-200">
                                        {permission.label}
                                      </span>
                                      <span className="mt-1 block text-xs leading-relaxed text-zinc-500">
                                        {permission.description}
                                      </span>
                                    </span>

                                    {checked && (
                                      <Check
                                        size={15}
                                        aria-hidden="true"
                                        className="mt-0.5 shrink-0 text-emerald-400"
                                      />
                                    )}
                                  </label>
                                );
                              })}
                            </div>
                          </section>
                        );
                      },
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-zinc-800 p-5 sm:flex-row sm:justify-between sm:p-6">
              <p className="hidden items-center text-xs text-zinc-500 sm:flex">
                {selectedPermissions.length} permissions selected
              </p>

              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleCloseEditor}
                  disabled={savingRole || loadingRolePermissions}
                  className={`${buttonClassName} border border-zinc-700 bg-zinc-900/50 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100`}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={onSaveRole}
                  disabled={
                    savingRole ||
                    permissionsLoading ||
                    permissions.length === 0 ||
                    loadingRolePermissions
                  }
                  className={`${buttonClassName} bg-emerald-400 font-semibold text-zinc-950 hover:bg-emerald-300`}
                >
                  {savingRole ? (
                    <LoaderCircle
                      size={16}
                      aria-hidden="true"
                      className="animate-spin"
                    />
                  ) : (
                    <Check size={16} aria-hidden="true" />
                  )}
                  {editingRoleId ? "Save changes" : "Create role"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {roleToDelete && (
        <ConfirmDialog
          title="Delete custom role?"
          description={`Are you sure you want to delete "${roleToDelete.name}"? This action cannot be undone.`}
          confirmLabel="Delete role"
          cancelLabel="Keep role"
          busy={deleting}
          variant="danger"
          onCancel={() => {
            if (!deleting) setRoleToDelete(null);
          }}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </section>
  );
}
