import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import type { PaymentStatus } from "../utils/paymentHelpers";

type StatusBadgeProps = {
  status: PaymentStatus;
};

const STATUS_STYLES: Record<
  PaymentStatus,
  {
    label: string;
    className: string;
    icon: typeof CheckCircle2;
  }
> = {
  pending: {
    label: "Pending",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    icon: Clock3,
  },
  approved: {
    label: "Approved",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    className: "border-red-500/20 bg-red-500/10 text-red-400",
    icon: XCircle,
  },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_STYLES[status];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${config.className}`}
    >
      <Icon size={13} />
      {config.label}
    </span>
  );
}
