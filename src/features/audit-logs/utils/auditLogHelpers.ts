import type { AuditLogRecord } from "../hooks/useAuditLogs";

export const AUDIT_ACTION_OPTIONS = [
  { value: "all", label: "All actions" },
  { value: "payment.approved", label: "Payment approved" },
  { value: "payment.rejected", label: "Payment rejected" },
  { value: "player.banned", label: "Player banned" },
  { value: "player.unbanned", label: "Player unbanned" },
  { value: "membership.granted", label: "Membership granted" },
  { value: "membership.expired", label: "Membership expired" },
  { value: "staff.assigned", label: "Staff assigned" },
  { value: "staff.role_changed", label: "Staff role changed" },
  { value: "staff.removed", label: "Staff removed" },
  {
    value: "staff.permissions_changed",
    label: "Role permissions changed",
  },
] as const;

export function formatAuditAction(action: string) {
  const option = AUDIT_ACTION_OPTIONS.find((item) => item.value === action);

  if (option) return option.label;

  return action
    .split(".")
    .map((part) =>
      part
        .replace(/_/g, " ")
        .replace(/\b\w/g, (character) => character.toUpperCase()),
    )
    .join(" · ");
}

export function formatAuditDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatAuditJson(value: Record<string, unknown> | null) {
  if (!value || Object.keys(value).length === 0) {
    return null;
  }

  return JSON.stringify(value, null, 2);
}

export function hasAuditDetails(log: AuditLogRecord) {
  return Boolean(
    (log.old_data && Object.keys(log.old_data).length > 0) ||
    (log.new_data && Object.keys(log.new_data).length > 0) ||
    (log.metadata && Object.keys(log.metadata).length > 0),
  );
}
