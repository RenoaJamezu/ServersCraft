
import {
  Clock,
  LoaderCircle,
  Mail,
  Shield,
  Users,
  X,
} from "lucide-react";

import Skeleton from "../../../components/ui/Skeleton";
import type { StaffInvitation } from "../hooks/useStaffInvitations";

type StaffOverviewProps = {
  staffCount: number;
  rolesCount: number;
  loading: boolean;
  rolesLoading: boolean;
  isOwner: boolean;
  canManageStaff: boolean;
  invitations: StaffInvitation[];
  invitationsLoading: boolean;
  cancellingInvitationId: string | null;
  onCancelInvitation: (invitation: StaffInvitation) => void;
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(date);
}

function InvitationListSkeleton() {
  return (
    <div className="divide-y divide-zinc-800/70" aria-hidden="true">
      {Array.from({ length: 2 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div className="flex min-w-0 items-start gap-3">
            <Skeleton className="mt-0.5 h-9 w-9 shrink-0 rounded-lg" />

            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-36 max-w-full" />
              <Skeleton className="h-3 w-44 max-w-full" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>

          <Skeleton className="h-9 w-full rounded-lg sm:w-36" />
        </div>
      ))}
    </div>
  );
}

type OverviewCardProps = {
  label: string;
  description: string;
  value: number;
  loading: boolean;
  icon: typeof Users;
};

function OverviewCard({
  label,
  description,
  value,
  loading,
  icon: Icon,
}: OverviewCardProps) {
  return (
    <article className="group relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 transition-colors hover:border-zinc-700 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-zinc-400">{label}</p>

          <div
            className="mt-3 flex min-h-9 items-center text-3xl font-semibold tracking-tight tabular-nums text-zinc-100"
            aria-live="polite"
          >
            {loading ? (
              <Skeleton className="h-8 w-14 rounded-md" />
            ) : (
              value.toLocaleString()
            )}
          </div>
        </div>

        <div
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/10 bg-emerald-400/10 text-emerald-400 transition-colors group-hover:bg-emerald-400/15"
        >
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-zinc-500">
        {description}
      </p>
    </article>
  );
}

export default function StaffOverview({
  staffCount,
  rolesCount,
  loading,
  rolesLoading,
  isOwner,
  canManageStaff,
  invitations,
  invitationsLoading,
  cancellingInvitationId,
  onCancelInvitation,
}: StaffOverviewProps) {
  return (
    <div className="space-y-7 sm:space-y-9">
      <section aria-labelledby="staff-overview-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="staff-overview-heading"
            className="text-sm font-semibold text-zinc-200"
          >
            Staff overview
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <OverviewCard
            label="Total staff"
            description="Accounts currently assigned to this server."
            value={staffCount}
            loading={loading}
            icon={Users}
          />

          {isOwner && (
            <OverviewCard
              label="Available roles"
              description="Roles available for staff assignments."
              value={rolesCount}
              loading={rolesLoading}
              icon={Shield}
            />
          )}
        </div>
      </section>

      {canManageStaff && (
        <section
          aria-labelledby="pending-invitations-heading"
          className="space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div
                aria-hidden="true"
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-700/70 bg-zinc-900 text-zinc-400"
              >
                <Mail size={17} />
              </div>

              <div className="min-w-0">
                <h2
                  id="pending-invitations-heading"
                  className="text-base font-semibold text-zinc-100"
                >
                  Pending invitations
                </h2>

                <p className="mt-1 text-sm text-zinc-500">
                  Invitations waiting for an account to accept or reject.
                </p>
              </div>
            </div>

            <div
              className="flex min-h-7 items-center self-start rounded-full border border-zinc-700/70 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-400 sm:self-center"
              aria-live="polite"
              aria-label={`${invitations.length} pending ${invitations.length === 1 ? "invitation" : "invitations"
                }`}
            >
              {invitationsLoading ? (
                <Skeleton className="h-3 w-8 rounded" />
              ) : (
                <>
                  <span className="tabular-nums text-zinc-200">
                    {invitations.length.toLocaleString()}
                  </span>
                  <span className="ml-1.5">pending</span>
                </>
              )}
            </div>
          </div>

          <div
            className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40"
            aria-busy={invitationsLoading}
          >
            {invitationsLoading ? (
              <InvitationListSkeleton />
            ) : invitations.length === 0 ? (
              <div className="flex min-h-44 flex-col items-center justify-center px-5 py-8 text-center">
                <div
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-500"
                >
                  <Clock size={20} />
                </div>

                <p className="mt-3 text-sm font-medium text-zinc-300">
                  No pending invitations
                </p>

                <p className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-500">
                  Invitations you send will appear here until the recipient
                  responds.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/70">
                {invitations.map((invitation) => {
                  const busy =
                    cancellingInvitationId === invitation.invitation_id;

                  return (
                    <div
                      key={invitation.invitation_id}
                      className="flex flex-col gap-4 px-4 py-4 transition-colors hover:bg-zinc-800/20 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          aria-hidden="true"
                          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-700/70 bg-zinc-950 text-zinc-400"
                        >
                          <Mail size={16} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-zinc-100">
                              {invitation.username}
                            </p>

                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/15 bg-amber-400/5 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-amber-400"
                              />
                              Awaiting response
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-zinc-400">
                            Invited as{" "}
                            <span className="font-medium text-zinc-200">
                              {invitation.role_name}
                            </span>
                          </p>

                          <p className="mt-1.5 text-xs text-zinc-500">
                            Sent {formatDate(invitation.invited_at)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onCancelInvitation(invitation)}
                        disabled={busy}
                        aria-label={`Cancel invitation for ${invitation.username}`}
                        className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs font-medium text-red-300 transition hover:border-red-500/30 hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
                      >
                        {busy ? (
                          <LoaderCircle
                            size={14}
                            aria-hidden="true"
                            className="animate-spin"
                          />
                        ) : (
                          <X size={14} aria-hidden="true" />
                        )}
                        {busy ? "Cancelling..." : "Cancel invitation"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
