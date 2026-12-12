
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";

import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import type { MembershipAdministrationPlayer } from "../../hooks/useMembershipAdministration";

export type MembershipAction =
  | "expire"
  | "grant-access"
  | "revoke-access"
  | "ban"
  | "unban";

type MembershipActionDialogProps = {
  action: MembershipAction;
  player: MembershipAdministrationPlayer;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

const ACTION_CONFIG: Record<
  MembershipAction,
  {
    title: string;
    description: string;
    confirmLabel: string;
    variant: "danger" | "primary";
    icon: typeof AlertTriangle;
  }
> = {
  expire: {
    title: "Expire membership?",
    description:
      "This will end the player's membership today, mark it as unpaid, and revoke game access. Their account status will remain unchanged.",
    confirmLabel: "Expire membership",
    variant: "danger",
    icon: Clock3,
  },
  "grant-access": {
    title: "Grant game access?",
    description:
      "This will allow the player to access the Minecraft server. Their account must be active and their membership valid.",
    confirmLabel: "Grant access",
    variant: "primary",
    icon: ShieldCheck,
  },
  "revoke-access": {
    title: "Revoke game access?",
    description:
      "The player will lose Minecraft game access. Their membership and account status will remain unchanged.",
    confirmLabel: "Revoke access",
    variant: "danger",
    icon: ShieldOff,
  },
  ban: {
    title: "Ban player?",
    description:
      "This will ban the player's account, revoke game access, and mark their active player workspace membership as banned. Their previous account status will be saved for unbanning.",
    confirmLabel: "Ban player",
    variant: "danger",
    icon: Ban,
  },
  unban: {
    title: "Unban player?",
    description:
      "Their previous account status will be restored, subject to current membership validity. Expired memberships will restore as inactive. Game access will remain revoked.",
    confirmLabel: "Unban player",
    variant: "primary",
    icon: CheckCircle2,
  },
};

export default function MembershipActionDialog({
  action,
  player,
  busy,
  onCancel,
  onConfirm,
}: MembershipActionDialogProps) {
  const config = ACTION_CONFIG[action];

  return (
    <ConfirmDialog
      title={config.title}
      description={`${config.description}\n\nPlayer: ${player.minecraft_username}`}
      confirmLabel={config.confirmLabel}
      variant={config.variant}
      icon={config.icon}
      busy={busy}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
