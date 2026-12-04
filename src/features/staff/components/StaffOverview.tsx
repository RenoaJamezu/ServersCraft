import { Clock, LoaderCircle, Mail, Shield, Users, X } from "lucide-react";

import Skeleton from "../../../components/ui/Skeleton";
import type { StaffInvitation } from "../hooks/useStaffInvitations";

type StaffOverviewProps = {
  staffCount: number;
  rolesCount: number;
  loading: boolean;
  rolesLoading: boolean;
  isOwner: boolean;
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
          className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-36 max-w-full rounded-md" />

            <div className="flex items-center gap-1.5">
              <Skeleton className="h-3 w-14 rounded-md" />
              <Skeleton className="h-3 w-20 rounded-md" />
            </div>

            <Skeleton className="h-3 w-28 rounded-md" />
          </div>

          <Skeleton className="h-10 w-full rounded-lg sm:w-36" />
        </div>
      ))}
    </div>
  );
}

export default function StaffOverview({
  staffCount,
  rolesCount,
  loading,
  rolesLoading,
  isOwner,
  invitations,
  invitationsLoading,
  cancellingInvitationId,
  onCancelInvitation,
}: StaffOverviewProps) {
  return (
    <div className="space-y-6 sm:space-y-8">
      <section aria-labelledby="staff-overview-heading" className="space-y-4">
        <h2
          id="staff-overview-heading"
          className="text-sm font-semibold text-zinc-200"
        >
          Staff overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-zinc-400">Total staff</p>
              <div
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400"
              >
                <Users size={18} />
              </div>
            </div>

            <div
              className="mt-4 flex h-8 items-center text-2xl font-semibold tabular-nums text-zinc-100"
              aria-live="polite"
            >
              {loading ? (
                <Skeleton className="h-7 w-14 rounded-md" />
              ) : (
                staffCount
              )}
            </div>

            <p className="mt-2 text-xs text-zinc-500">
              Accounts assigned to this server
            </p>
          </article>

          {isOwner && (
            <article className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-zinc-400">Available roles</p>
                <div
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400"
                >
                  <Shield size={18} />
                </div>
              </div>

              <div
                className="mt-4 flex h-8 items-center text-2xl font-semibold tabular-nums text-zinc-100"
                aria-live="polite"
              >
                {rolesLoading ? (
                  <Skeleton className="h-7 w-14 rounded-md" />
                ) : (
                  rolesCount
                )}
              </div>

              <p className="mt-2 text-xs text-zinc-500">
                Roles available for staff assignments
              </p>
            </article>
          )}
        </div>
      </section>

      {isOwner && (
        <section
          aria-labelledby="pending-invitations-heading"
          className="space-y-5"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Mail size={17} aria-hidden="true" className="text-zinc-400" />
                <h2
                  id="pending-invitations-heading"
                  className="text-lg font-semibold text-zinc-100"
                >
                  Pending invitations
                </h2>
              </div>

              <p className="text-sm text-zinc-500">
                Invitations waiting for an account to accept or reject.
              </p>
            </div>

            <div
              className="flex h-5 items-center text-sm text-zinc-500"
              aria-live="polite"
              aria-label={`${invitations.length} pending ${
                invitations.length === 1 ? "invitation" : "invitations"
              }`}
            >
              {invitationsLoading ? (
                <Skeleton className="h-4 w-24 rounded-md" />
              ) : (
                <>
                  <span className="font-medium tabular-nums text-zinc-300">
                    {invitations.length.toLocaleString()}
                  </span>
                  <span className="ml-1">
                    {invitations.length === 1 ? "invitation" : "invitations"}
                  </span>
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
              <div className="flex min-h-40 flex-col items-center justify-center px-5 text-center">
                <Clock size={24} aria-hidden="true" className="text-zinc-600" />
                <p className="mt-3 text-sm font-medium text-zinc-300">
                  No pending invitations
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Invitations you send will appear here.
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
                      className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-100">
                          {invitation.username}
                        </p>
                        <p className="mt-1 text-sm text-zinc-400">
                          Invited as{" "}
                          <span className="font-medium text-zinc-200">
                            {invitation.role_name}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">
                          Sent {formatDate(invitation.invited_at)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onCancelInvitation(invitation)}
                        disabled={busy}
                        aria-label={`Cancel invitation for ${invitation.username}`}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-500/20 px-3.5 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busy ? (
                          <LoaderCircle
                            size={15}
                            aria-hidden="true"
                            className="animate-spin"
                          />
                        ) : (
                          <X size={15} aria-hidden="true" />
                        )}
                        Cancel invitation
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
