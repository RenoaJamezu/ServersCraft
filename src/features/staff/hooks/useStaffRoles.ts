import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

  const contextKey = `${serverId ?? ""}:${enabled}`;
  const contextRef = useRef(contextKey);
  contextRef.current = contextKey;

  const savingContextsRef = useRef(new Set<string>());
  const deletingContextsRef = useRef(new Set<string>());

  const rolesQueryKey = useMemo(
    () => ["server-staff-roles", serverId] as const,
    [serverId],
  );

  const permissionsQueryKey = useMemo(
    () => ["server-staff-permissions", serverId] as const,
    [serverId],
  );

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
    staleTime: 30_000,
    gcTime: 10 * 60 * 1000,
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
    staleTime: 30_000,
    gcTime: 10 * 60 * 1000,
  });

  const roles = rolesQuery.data ?? [];
  const permissions = permissionsQuery.data ?? [];

  const assignablePermissionKeys = useMemo(
    () =>
      new Set(
        permissions
          .filter((permission) => permission.is_assignable_to_staff)
          .map((permission) => permission.permission_key),
      ),
    [permissions],
  );

  const rolesLoading = rolesQuery.isLoading;
  const permissionsLoading = permissionsQuery.isLoading;

  const error =
    rolesQuery.error?.message ?? permissionsQuery.error?.message ?? null;

  useEffect(() => {
    setSavingRole(false);
    setDeletingRoleId(null);
    setActionError(null);
    setSuccessMessage(null);
  }, [contextKey]);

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

      const operationContext = contextKey;

      const { data, error: fetchError } = await supabase
        .from("server_role_permissions")
        .select("permission_key")
        .eq("server_id", serverId)
        .eq("role_id", roleId);

      if (operationContext !== contextRef.current) return null;

      if (fetchError) {
        setActionError(fetchError.message);
        return null;
      }

      return (data ?? [])
        .map((item) => item.permission_key)
        .filter((key) => assignablePermissionKeys.has(key));
    },
    [serverId, enabled, contextKey, assignablePermissionKeys],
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
  }, [serverId, enabled, queryClient, rolesQueryKey]);

  const saveRole = useCallback(
    async ({
      roleId,
      name,
      description,
      permissionKeys,
    }: SaveRoleInput): Promise<boolean> => {
      if (!serverId || !enabled) return false;

      const operationContext = contextKey;

      if (savingContextsRef.current.has(operationContext)) return false;

      savingContextsRef.current.add(operationContext);
      setSavingRole(true);
      setActionError(null);
      setSuccessMessage(null);

      try {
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

          if (updateError) throw updateError;
        } else {
          const { data, error: createError } = await supabase.rpc(
            "create_server_role",
            {
              p_server_id: serverId,
              p_name: name.trim(),
              p_description: description.trim() || null,
            },
          );

          if (createError) throw createError;

          targetRoleId = data as string;
        }

        if (!targetRoleId) {
          throw new Error(
            "The role was saved, but its ID could not be retrieved.",
          );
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
          throw new Error(
            `The role was saved, but its permissions could not be updated: ${permissionsError.message}`,
          );
        }

        await queryClient.invalidateQueries({
          queryKey: rolesQueryKey,
        });

        if (operationContext !== contextRef.current) return false;

        setSuccessMessage(
          roleId ? "Role updated successfully." : "Role created successfully.",
        );

        return true;
      } catch (error) {
        if (operationContext === contextRef.current) {
          setActionError(
            error instanceof Error ? error.message : "Unable to save the role.",
          );
        }

        await queryClient.invalidateQueries({
          queryKey: rolesQueryKey,
        });

        return false;
      } finally {
        savingContextsRef.current.delete(operationContext);

        if (operationContext === contextRef.current) {
          setSavingRole(false);
        }
      }
    },
    [
      serverId,
      enabled,
      contextKey,
      assignablePermissionKeys,
      queryClient,
      rolesQueryKey,
    ],
  );

  const deleteRole = useCallback(
    async (roleId: string): Promise<boolean> => {
      if (!serverId || !enabled) return false;

      const operationContext = contextKey;

      if (deletingContextsRef.current.has(operationContext)) return false;

      deletingContextsRef.current.add(operationContext);
      setDeletingRoleId(roleId);
      setActionError(null);
      setSuccessMessage(null);

      try {
        const { error: deleteError } = await supabase.rpc(
          "delete_server_role",
          {
            p_server_id: serverId,
            p_role_id: roleId,
          },
        );

        if (deleteError) throw deleteError;

        await queryClient.invalidateQueries({
          queryKey: rolesQueryKey,
        });

        if (operationContext !== contextRef.current) return false;

        setSuccessMessage("Role deleted successfully.");

        return true;
      } catch (error) {
        if (operationContext === contextRef.current) {
          setActionError(
            error instanceof Error
              ? error.message
              : "Unable to delete the role.",
          );
        }

        return false;
      } finally {
        deletingContextsRef.current.delete(operationContext);

        if (operationContext === contextRef.current) {
          setDeletingRoleId(null);
        }
      }
    },
    [serverId, enabled, contextKey, queryClient, rolesQueryKey],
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
