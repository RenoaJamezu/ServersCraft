import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../../utils/supabase";
import type { Permission, ServerRole } from "../types";

interface UseStaffRolesOptions {
  serverId: string | undefined;
  enabled?: boolean;
}

interface SaveRoleInput {
  roleId?: string;
  name: string;
  description: string;
  permissionKeys: string[];
}

export function useStaffRoles({
  serverId,
  enabled = true,
}: UseStaffRolesOptions) {
  const queryClient = useQueryClient();

  const [savingRole, setSavingRole] = useState(false);
  const [deletingRoleId, setDeletingRoleId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const rolesQueryKey = ["server-staff-roles", serverId] as const;
  const permissionsQueryKey = ["server-staff-permissions", serverId] as const;

  const rolesQuery = useQuery({
    queryKey: rolesQueryKey,
    enabled: Boolean(serverId && enabled),
    queryFn: async () => {
      if (!serverId) {
        throw new Error("Server could not be identified.");
      }

      const { data, error } = await supabase
        .from("server_roles")
        .select("id, name, description, is_system")
        .eq("server_id", serverId)
        .order("is_system", { ascending: false })
        .order("name", { ascending: true });

      if (error) throw error;

      return (data ?? []) as ServerRole[];
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const permissionsQuery = useQuery({
    queryKey: permissionsQueryKey,
    enabled: Boolean(serverId && enabled),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("server_permission_catalog")
        .select(
          "permission_key, category, label, description, is_assignable_to_staff",
        )
        .eq("is_assignable_to_staff", true)
        .order("category", { ascending: true })
        .order("label", { ascending: true });

      if (error) throw error;

      return (data ?? []) as Permission[];
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const roles = rolesQuery.data ?? [];
  const permissions = permissionsQuery.data ?? [];

  const assignablePermissionKeys = new Set(
    permissions
      .filter((permission) => permission.is_assignable_to_staff)
      .map((permission) => permission.permission_key),
  );

  const rolesLoading = rolesQuery.isLoading;
  const permissionsLoading = permissionsQuery.isLoading;

  const error =
    rolesQuery.error?.message ?? permissionsQuery.error?.message ?? null;

  const loadRoles = useCallback(async () => {
    if (!serverId || !enabled) return;

    await rolesQuery.refetch();
  }, [serverId, enabled, rolesQuery.refetch]);

  const loadPermissions = useCallback(async () => {
    if (!serverId || !enabled) return;

    await permissionsQuery.refetch();
  }, [serverId, enabled, permissionsQuery.refetch]);

  const loadRolePermissions = useCallback(
    async (roleId: string): Promise<string[] | null> => {
      if (!serverId || !enabled) return null;

      const { data, error: fetchError } = await supabase
        .from("server_role_permissions")
        .select("permission_key")
        .eq("server_id", serverId)
        .eq("role_id", roleId);

      if (fetchError) {
        setActionError(fetchError.message);
        return null;
      }

      return (data ?? [])
        .map((item) => item.permission_key)
        .filter((key) => assignablePermissionKeys.has(key));
    },
    [serverId, enabled, permissions],
  );

  // Keep cached role data synchronized with database changes.
  useEffect(() => {
    if (!serverId || !enabled) return;

    const channel = supabase
      .channel(`server-staff-roles-${serverId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_roles",
          filter: `server_id=eq.${serverId}`,
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: rolesQueryKey,
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_role_permissions",
          filter: `server_id=eq.${serverId}`,
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: rolesQueryKey,
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [serverId, enabled, queryClient]);

  // Automatically dismiss success messages after four seconds.
  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage(null);
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const saveRole = useCallback(
    async ({
      roleId,
      name,
      description,
      permissionKeys,
    }: SaveRoleInput): Promise<boolean> => {
      if (!serverId || !enabled) return false;

      setSavingRole(true);
      setActionError(null);
      setSuccessMessage(null);

      // Only allow permissions currently marked as assignable to staff.
      const safePermissionKeys = [
        ...new Set(
          permissionKeys.filter((key) => assignablePermissionKeys.has(key)),
        ),
      ];

      let targetRoleId = roleId;

      if (roleId) {
        const { error: updateError } = await supabase.rpc(
          "update_server_role",
          {
            p_server_id: serverId,
            p_role_id: roleId,
            p_name: name.trim(),
            p_description: description.trim() || null,
          },
        );

        if (updateError) {
          setActionError(updateError.message);
          setSavingRole(false);
          return false;
        }
      } else {
        const { data, error: createError } = await supabase.rpc(
          "create_server_role",
          {
            p_server_id: serverId,
            p_name: name.trim(),
            p_description: description.trim() || null,
          },
        );

        if (createError) {
          setActionError(createError.message);
          setSavingRole(false);
          return false;
        }

        targetRoleId = data as string;
      }

      if (!targetRoleId) {
        setActionError(
          "The role was saved, but its ID could not be retrieved.",
        );

        await loadRoles();
        setSavingRole(false);
        return false;
      }

      const { error: permissionsError } = await supabase.rpc(
        "set_server_role_permissions",
        {
          p_server_id: serverId,
          p_role_id: targetRoleId,
          p_permission_keys: safePermissionKeys,
        },
      );

      if (permissionsError) {
        setActionError(
          `The role was saved, but its permissions could not be updated: ${permissionsError.message}`,
        );

        await loadRoles();
        setSavingRole(false);
        return false;
      }

      await loadRoles();

      setSuccessMessage(
        roleId ? "Role updated successfully." : "Role created successfully.",
      );

      setSavingRole(false);
      return true;
    },
    [serverId, enabled, loadRoles, permissions],
  );

  const deleteRole = useCallback(
    async (roleId: string): Promise<boolean> => {
      if (!serverId || !enabled) return false;

      setDeletingRoleId(roleId);
      setActionError(null);
      setSuccessMessage(null);

      const { error: deleteError } = await supabase.rpc("delete_server_role", {
        p_server_id: serverId,
        p_role_id: roleId,
      });

      if (deleteError) {
        setActionError(deleteError.message);
        setDeletingRoleId(null);
        return false;
      }

      await loadRoles();

      setSuccessMessage("Role deleted successfully.");
      setDeletingRoleId(null);

      return true;
    },
    [serverId, enabled, loadRoles],
  );

  const clearMessages = useCallback(() => {
    setActionError(null);
    setSuccessMessage(null);
  }, []);

  return {
    roles,
    permissions,
    rolesLoading,
    permissionsLoading,
    savingRole,
    deletingRoleId,
    error,
    actionError,
    successMessage,
    loadRoles,
    loadPermissions,
    loadRolePermissions,
    saveRole,
    deleteRole,
    setActionError,
    setSuccessMessage,
    clearMessages,
  };
}
