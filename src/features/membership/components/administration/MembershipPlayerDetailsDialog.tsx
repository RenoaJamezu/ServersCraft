import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileImage,
  Image as ImageIcon,
  Repeat,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserRound,
  X,
  XCircle,
} from "lucide-react";

import Button from "../../../../components/ui/Button";
import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import { useBodyScrollLock } from "../../../../hooks/useBodyScrollLock";
import {
  formatDate,
  formatDateTime,
  getMembershipStatus,
  hasValidMembership,
} from "../../utils/membershipHelpers";
import type {
  MembershipAdministrationPlayer,
  MembershipAdministrationSubscription,
  MembershipAdministrationWarning,
} from "../../hooks/useMembershipAdministration";
import type { MembershipAction } from "./MembershipActionDialog";

type Tab = "overview" | "subscriptions" | "warnings";

type MembershipPlayerDetailsDialogProps = {
  player: MembershipAdministrationPlayer;
  subscriptions: MembershipAdministrationSubscription[];
  warnings: MembershipAdministrationWarning[];
  canViewWarnings: boolean;
  today: string;
  timezone: string;
  busy: boolean;
  warningBusy: boolean;
  canManage: boolean;
  canManageWarnings: boolean;
  onClose: () => void;
  onGrantMembership: (player: MembershipAdministrationPlayer) => void;
  onAction: (
    action: MembershipAction,
    player: MembershipAdministrationPlayer,
  ) => void;
  onIssueWarning: (player: MembershipAdministrationPlayer) => void;
  onDismissWarning: (warningId: string) => void;
  onRemoveWarningEvidence?: (evidenceId: string) => Promise<void>;
};

const TAB_IDS: Record<Tab, string> = {
  overview: "membership-player-overview",
  subscriptions: "membership-player-subscriptions",
  warnings: "membership-player-warnings",
};

function getEditionLabel(
  edition: MembershipAdministrationPlayer["minecraft_edition"],
) {
  switch (edition) {
    case "java":
      return "Java Edition";
    case "bedrock":
      return "Bedrock Edition";
    default:
      return "Not recorded";
  }
}

function getAccountTone(status: MembershipAdministrationPlayer["status"]) {
  switch (status) {
    case "active":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
    case "inactive":
      return "border-amber-400/20 bg-amber-400/10 text-amber-300";
    case "banned":
      return "border-red-400/20 bg-red-400/10 text-red-300";
  }
}

function getAccessTone(
  status: MembershipAdministrationPlayer["game_access_status"],
) {
  switch (status) {
    case "whitelisted":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
    case "revoked":
      return "border-red-400/20 bg-red-400/10 text-red-300";
    case "blocked":
      return "border-zinc-700 bg-zinc-800/70 text-zinc-300";
  }
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function StatusBadge({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-md border px-2 py-1 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-800/30 p-3">
      <p className="mb-1.5 text-xs font-medium text-zinc-500">{label}</p>
      {children}
    </div>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-800/20 px-4 py-8 text-center text-sm text-zinc-500">
      {children}
    </div>
  );
}

export default function MembershipPlayerDetailsDialog({
  player,
  subscriptions,
  warnings,
  canViewWarnings,
  today,
  timezone,
  busy,
  warningBusy,
  canManage,
  canManageWarnings,
  onClose,
  onGrantMembership,
  onAction,
  onIssueWarning,
  onDismissWarning,
  onRemoveWarningEvidence,
}: MembershipPlayerDetailsDialogProps) {
  useBodyScrollLock(true);

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [evidenceToRemove, setEvidenceToRemove] = useState<{
    id: string;
    fileName: string;
  } | null>(null);

  const membership = getMembershipStatus(player, today);
  const validMembership = hasValidMembership(player, today);
  const canSeeWarnings = canViewWarnings || canManageWarnings;

  useEffect(() => {
    if (!canSeeWarnings && activeTab === "warnings") {
      setActiveTab("overview");
    }
  }, [activeTab, canSeeWarnings]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      if (evidenceToRemove) {
        event.preventDefault();

        if (!warningBusy) {
          setEvidenceToRemove(null);
        }

        return;
      }

      onClose();
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, evidenceToRemove, warningBusy]);

  const activeWarnings = warnings.filter(
    (warning) => !warning.dismissed_at,
  ).length;

  const accountLabel =
    player.status === "banned"
      ? "Banned"
      : player.status === "active"
        ? "Active"
        : "Inactive";

  const accessLabel =
    player.game_access_status === "whitelisted"
      ? "Whitelisted"
      : player.game_access_status === "revoked"
        ? "Revoked"
        : "Blocked";

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    {
      id: "subscriptions",
      label: "Subscriptions",
      count: subscriptions.length,
    },
    ...(canSeeWarnings
      ? [
          {
            id: "warnings" as const,
            label: "Warnings",
            count: warnings.length,
          },
        ]
      : []),
  ];

  async function handleEvidenceRemove() {
    if (
      !evidenceToRemove ||
      !canManageWarnings ||
      !onRemoveWarningEvidence ||
      warningBusy
    ) {
      return;
    }

    try {
      await onRemoveWarningEvidence(evidenceToRemove.id);
      setEvidenceToRemove(null);
    } catch {
      // Keep the confirmation open so the user can retry.
      // The mutation hook already displays the error toast.
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-3 backdrop-blur-sm sm:p-5"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !evidenceToRemove) {
            onClose();
          }
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="membership-player-dialog-title"
          className="my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl sm:max-h-[calc(100dvh-2.5rem)]"
        >
          <header className="flex shrink-0 items-center gap-3 border-b border-zinc-800 p-4 sm:p-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-zinc-300">
              <UserRound size={18} aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              <h2
                id="membership-player-dialog-title"
                className="truncate text-base font-semibold text-white"
              >
                {player.minecraft_username}
              </h2>
              <p className="mt-0.5 truncate text-xs text-zinc-500">
                {player.discord_username || "No Discord username"}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close player details"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <nav
            className="flex shrink-0 gap-1 overflow-x-auto border-b border-zinc-800 px-4 sm:px-5"
            aria-label="Player details sections"
            role="tablist"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                id={`${TAB_IDS[tab.id]}-tab`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`${TAB_IDS[tab.id]}-panel`}
                tabIndex={activeTab === tab.id ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 ${
                  activeTab === tab.id
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-zinc-500 hover:text-zinc-200"
                }`}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-xs tabular-nums text-zinc-400">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div
            id={`${TAB_IDS[activeTab]}-panel`}
            role="tabpanel"
            aria-labelledby={`${TAB_IDS[activeTab]}-tab`}
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 focus-visible:outline-none sm:p-5"
          >
            {activeTab === "overview" && (
              <div className="space-y-5">
                <section>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Account
                  </h3>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Detail label="Minecraft edition">
                      <p className="text-sm font-medium text-zinc-200">
                        {getEditionLabel(player.minecraft_edition)}
                      </p>
                    </Detail>

                    <Detail label="Account status">
                      <StatusBadge
                        label={accountLabel}
                        className={getAccountTone(player.status)}
                      />
                    </Detail>

                    <Detail label="Game access">
                      <StatusBadge
                        label={accessLabel}
                        className={getAccessTone(player.game_access_status)}
                      />
                    </Detail>

                    <Detail label="Membership status">
                      <StatusBadge
                        label={membership.label}
                        className={membership.style}
                      />
                    </Detail>

                    <Detail label="Membership started">
                      <p className="text-sm font-medium text-zinc-200">
                        {formatDate(player.membership_started_at, timezone)}
                      </p>
                    </Detail>

                    <Detail
                      label={
                        player.membership_is_lifetime
                          ? "Membership expiry"
                          : "Paid through"
                      }
                    >
                      <p className="text-sm font-medium text-zinc-200">
                        {player.membership_is_lifetime
                          ? "Lifetime"
                          : formatDate(player.paid_through, timezone)}
                      </p>
                    </Detail>

                    <Detail label="Current subscriptions">
                      <p className="text-sm font-medium text-zinc-200">
                        {subscriptions.length}
                      </p>
                    </Detail>
                  </div>
                </section>

                {canManage && (
                  <section className="border-t border-zinc-800 pt-4">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Membership actions
                    </h3>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {player.game_access_status === "whitelisted" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => onAction("revoke-access", player)}
                          disabled={busy}
                          leftIcon={<ShieldOff size={13} />}
                        >
                          Revoke access
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="w-full"
                          onClick={() => onAction("grant-access", player)}
                          disabled={
                            !validMembership ||
                            player.status !== "active" ||
                            busy
                          }
                          leftIcon={<ShieldCheck size={13} />}
                        >
                          Grant access
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        onClick={() => onAction("expire", player)}
                        disabled={!validMembership || busy}
                        leftIcon={<Clock3 size={13} />}
                      >
                        Expire
                      </Button>

                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => onGrantMembership(player)}
                        disabled={player.status === "banned" || busy}
                        leftIcon={<CalendarClock size={13} />}
                      >
                        {validMembership ? "Extend" : "Activate"}
                      </Button>

                      {player.status === "banned" ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="w-full"
                          onClick={() => onAction("unban", player)}
                          disabled={busy}
                          leftIcon={<CheckCircle2 size={13} />}
                        >
                          Unban
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="danger"
                          className="w-full"
                          onClick={() => onAction("ban", player)}
                          disabled={busy}
                          leftIcon={<Ban size={13} />}
                        >
                          Ban
                        </Button>
                      )}
                    </div>
                  </section>
                )}

                {canManageWarnings && (
                  <section className="border-t border-zinc-800 pt-4">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Moderation
                    </h3>

                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      onClick={() => onIssueWarning(player)}
                      disabled={warningBusy}
                      leftIcon={<AlertTriangle size={13} />}
                    >
                      Issue warning
                    </Button>
                  </section>
                )}
              </div>
            )}

            {activeTab === "subscriptions" && (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-100">
                      Current subscriptions
                    </h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      Active fixed-duration subscription benefits.
                    </p>
                  </div>

                  <Repeat
                    size={18}
                    className="shrink-0 text-zinc-500"
                    aria-hidden="true"
                  />
                </div>

                {subscriptions.length === 0 ? (
                  <EmptyState>No active subscriptions.</EmptyState>
                ) : (
                  subscriptions.map((subscription) => (
                    <article
                      key={subscription.subscription_period_id}
                      className="rounded-xl border border-zinc-800 bg-zinc-800/30 p-4"
                    >
                      <h4 className="break-words text-sm font-semibold text-zinc-200">
                        {subscription.offer_name}
                      </h4>

                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Detail label="Started">
                          <p className="text-sm text-zinc-300">
                            {formatDate(subscription.starts_at, timezone)}
                          </p>
                        </Detail>

                        <Detail label="Expires">
                          <p className="text-sm text-zinc-300">
                            {formatDate(subscription.expires_at, timezone)}
                          </p>
                        </Detail>
                      </div>
                    </article>
                  ))
                )}
              </section>
            )}

            {activeTab === "warnings" && canSeeWarnings && (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-100">
                      Warning history
                    </h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      {activeWarnings} active · {warnings.length} total
                    </p>
                  </div>

                  <AlertTriangle
                    size={18}
                    className="shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                </div>

                {warnings.length === 0 ? (
                  <EmptyState>No warnings recorded.</EmptyState>
                ) : (
                  warnings.map((warning) => (
                    <article
                      key={warning.warning_id}
                      className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-800/30 p-4"
                    >
                      <div className="flex min-w-0 items-start justify-between gap-3">
                        <h4 className="min-w-0 break-words text-sm font-semibold text-zinc-200">
                          {warning.reason}
                        </h4>

                        {warning.dismissed_at ? (
                          <StatusBadge
                            label="Dismissed"
                            className="shrink-0 border-zinc-700 bg-zinc-800 text-zinc-400"
                          />
                        ) : (
                          <StatusBadge
                            label="Active"
                            className="shrink-0 border-amber-400/20 bg-amber-400/10 text-amber-300"
                          />
                        )}
                      </div>

                      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-400">
                        {warning.description}
                      </p>

                      {warning.evidence.length > 0 ? (
                        <section className="mt-4">
                          <div className="mb-3 flex items-center gap-2">
                            <ImageIcon
                              size={14}
                              className="text-zinc-400"
                              aria-hidden="true"
                            />
                            <h5 className="text-xs font-semibold text-zinc-300">
                              Evidence ({warning.evidence.length})
                            </h5>
                          </div>

                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {warning.evidence.map((evidence) => (
                              <div
                                key={evidence.id}
                                className="group min-w-0 overflow-hidden rounded-lg border border-zinc-700 bg-zinc-900"
                              >
                                <a
                                  href={evidence.signed_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Open evidence image: ${evidence.file_name}`}
                                  className="relative block aspect-square overflow-hidden bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400"
                                >
                                  <img
                                    src={evidence.signed_url}
                                    alt={evidence.file_name}
                                    loading="lazy"
                                    className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                                  />

                                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                                    <ExternalLink
                                      size={20}
                                      aria-hidden="true"
                                    />
                                  </span>
                                </a>

                                <div className="flex min-w-0 items-start gap-2 p-2">
                                  <FileImage
                                    size={14}
                                    className="mt-0.5 shrink-0 text-zinc-500"
                                    aria-hidden="true"
                                  />

                                  <div className="min-w-0 flex-1">
                                    <p
                                      className="truncate text-xs font-medium text-zinc-300"
                                      title={evidence.file_name}
                                    >
                                      {evidence.file_name}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-zinc-500">
                                      {formatFileSize(evidence.file_size)}
                                    </p>
                                  </div>

                                  {canManageWarnings &&
                                    onRemoveWarningEvidence && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEvidenceToRemove({
                                            id: evidence.id,
                                            fileName: evidence.file_name,
                                          })
                                        }
                                        disabled={warningBusy}
                                        aria-label={`Remove ${evidence.file_name}`}
                                        title="Remove evidence"
                                        className="flex size-7 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-red-400/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                                      >
                                        <Trash2 size={13} aria-hidden="true" />
                                      </button>
                                    )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>
                      ) : warning.evidence_path ? (
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/60 p-3">
                          <FileImage
                            size={15}
                            className="shrink-0 text-zinc-500"
                            aria-hidden="true"
                          />
                          <p className="text-xs text-zinc-400">
                            Legacy evidence attachment recorded. It is not
                            available in the current evidence gallery.
                          </p>
                        </div>
                      ) : null}

                      <div className="mt-4 space-y-3 border-t border-zinc-700/60 pt-3">
                        <p className="text-xs leading-relaxed text-zinc-500">
                          Issued by{" "}
                          <span className="text-zinc-300">
                            {warning.issued_by_username || "Unknown"}
                          </span>
                          {" · "}
                          {formatDateTime(warning.created_at, timezone)}
                        </p>

                        <div className="flex items-start gap-2">
                          {warning.acknowledged_at ? (
                            <>
                              <CheckCircle2
                                size={14}
                                className="mt-0.5 shrink-0 text-emerald-400"
                                aria-hidden="true"
                              />
                              <p className="text-xs leading-relaxed text-emerald-300">
                                Acknowledged{" "}
                                {formatDateTime(
                                  warning.acknowledged_at,
                                  timezone,
                                )}
                              </p>
                            </>
                          ) : (
                            <>
                              <Clock3
                                size={14}
                                className="mt-0.5 shrink-0 text-amber-400"
                                aria-hidden="true"
                              />
                              <p className="text-xs text-amber-300">
                                Awaiting acknowledgment
                              </p>
                            </>
                          )}
                        </div>

                        {warning.dismissed_at && (
                          <div className="flex items-start gap-2">
                            <XCircle
                              size={14}
                              className="mt-0.5 shrink-0 text-zinc-500"
                              aria-hidden="true"
                            />
                            <p className="text-xs leading-relaxed text-zinc-500">
                              Dismissed by{" "}
                              {warning.dismissed_by_username || "Unknown"}
                              {" · "}
                              {formatDateTime(warning.dismissed_at, timezone)}
                            </p>
                          </div>
                        )}
                      </div>

                      {canManageWarnings && !warning.dismissed_at && (
                        <div className="mt-4 border-t border-zinc-700/60 pt-3">
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full"
                            onClick={() => onDismissWarning(warning.warning_id)}
                            disabled={warningBusy}
                          >
                            Dismiss warning
                          </Button>
                        </div>
                      )}
                    </article>
                  ))
                )}

                {canManageWarnings && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    onClick={() => onIssueWarning(player)}
                    disabled={warningBusy}
                    leftIcon={<AlertTriangle size={13} />}
                  >
                    Issue warning
                  </Button>
                )}
              </section>
            )}
          </div>
        </section>
      </div>

      {evidenceToRemove && (
        <ConfirmDialog
          title="Remove warning evidence"
          description={`Are you sure you want to remove "${evidenceToRemove.fileName}"? This attachment will no longer be available in the warning history.`}
          confirmLabel="Remove evidence"
          cancelLabel="Keep evidence"
          busy={warningBusy}
          onCancel={() => {
            if (!warningBusy) {
              setEvidenceToRemove(null);
            }
          }}
          onConfirm={handleEvidenceRemove}
        />
      )}
    </>
  );
}
