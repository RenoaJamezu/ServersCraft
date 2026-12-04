import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import Badge from "./Badge";
import type { BadgeVariant } from "./Badge";

export type StatusType =
  | "pending"
  | "approved"
  | "rejected"
  | "active"
  | "inactive"
  | "expired"
  | "paid"
  | "unpaid"
  | "fulfilled"
  | "cancelled";

type StatusBadgeProps = {
  status: StatusType;
  label?: string;
  icon?: ReactNode;
  className?: string;
};

const STATUS_CONFIG: Record<
  StatusType,
  {
    label: string;
    variant: BadgeVariant;
    icon: typeof CheckCircle2;
  }
> = {
  pending: {
    label: "Pending",
    variant: "warning",
    icon: Clock3,
  },
  approved: {
    label: "Approved",
    variant: "success",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    variant: "danger",
    icon: XCircle,
  },
  active: {
    label: "Active",
    variant: "success",
    icon: CheckCircle2,
  },
  inactive: {
    label: "Inactive",
    variant: "neutral",
    icon: XCircle,
  },
  expired: {
    label: "Expired",
    variant: "danger",
    icon: Clock3,
  },
  paid: {
    label: "Paid",
    variant: "success",
    icon: CheckCircle2,
  },
  unpaid: {
    label: "Unpaid",
    variant: "warning",
    icon: Clock3,
  },
  fulfilled: {
    label: "Fulfilled",
    variant: "success",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    variant: "neutral",
    icon: XCircle,
  },
};

export default function StatusBadge({
  status,
  label,
  icon,
  className = "",
}: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <Badge
      variant={config.variant}
      icon={icon ?? <Icon size={13} aria-hidden="true" />}
      className={className}
    >
      {label ?? config.label}
    </Badge>
  );
}
