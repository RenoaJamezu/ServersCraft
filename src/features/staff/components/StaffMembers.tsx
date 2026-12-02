import { Search, Users } from "lucide-react";
import Skeleton from "../../../components/ui/Skeleton";
import type { ServerRole, StaffMember } from "../types";

type StaffMembersProps = {
  staff: StaffMember[];
  filteredStaff: StaffMember[];
  roles: ServerRole[];
  isOwner: boolean;
  loading: boolean;
  checkingOwnership: boolean;
  error: string | null;
  search: string;
  changingRoleId: string | null;
  removingUserId: string | null;
  onSearchChange: (value: string) => void;
  onReload: () => void;
  onChangeRole: (member: StaffMember, roleId: string) => void;
  onRequestRemove: (member: StaffMember) => void;
};

const inputClassName =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-400/20";

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(date);
}

function StaffListSkeleton({ isOwner }: { isOwner: boolean }) {
  return (
    <div className="divide-y divide-zinc-800/70">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div className="flex min-w-0 items-center gap-3">
            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />

            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-32 max-w-full" />
              <Skeleton className="h-3 w-28 max-w-full" />
              <Skeleton className="h-3 w-44 max-w-full" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
            {isOwner ? (
              <>
                <Skeleton className="h-10 w-32 rounded-lg" />
                <Skeleton className="h-10 w-20 rounded-lg" />
              </>
            ) : (
              <Skeleton className="h-8 w-24 rounded-lg" />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function StaffMembers({
  staff,
  filteredStaff,
  roles,
  isOwner,
  loading,
  checkingOwnership,
  error,
  search,
  changingRoleId,
  removingUserId,
  onSearchChange,
  onReload,
  onChangeRole,
  onRequestRemove,
}: StaffMembersProps) {
  const isLoading = loading || checkingOwnership;

  return (
    <section className="mt-10 border-t border-zinc-800 pt-6">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Staff members</h2>

          <div className="mt-1 min-h-5 text-sm text-zinc-500">
            {isLoading ? (
              <Skeleton className="h-4 w-36" />
            ) : (
              <>
                {filteredStaff.length.toLocaleString()}{" "}
                {filteredStaff.length === 1 ? "staff member" : "staff members"}
                {search.trim()
                  ? " matching your search"
                  : " assigned to this server"}
              </>
            )}
          </div>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search staff..."
            aria-label="Search staff members"
            className={`${inputClassName} pl-9`}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        {isLoading ? (
          <StaffListSkeleton isOwner={isOwner} />
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={onReload}
              className="mt-4 inline-flex items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
            >
              Try again
            </button>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center px-5 text-center">
            <Users size={26} className="text-zinc-600" />
            <p className="mt-3 text-sm font-medium text-zinc-300">
              {staff.length === 0
                ? "No staff members yet"
                : "No matching staff members"}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {staff.length === 0
                ? "Staff members will appear here after they accept an invitation."
                : "Try searching for a different username."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/70">
            {filteredStaff.map((member) => {
              const changing = changingRoleId === member.staff_user_id;
              const removing = removingUserId === member.staff_user_id;
              const busy = changing || removing;

              return (
                <div
                  key={member.staff_user_id}
                  className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-400/10 bg-emerald-400/10 text-sm font-semibold text-emerald-300">
                      {member.username.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-100">
                        {member.username}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        Assigned {formatDate(member.assigned_at)}
                      </p>
                      {member.role_description && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                          {member.role_description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
                    {isOwner ? (
                      <>
                        <select
                          value={member.role_id}
                          onChange={(event) =>
                            onChangeRole(member, event.target.value)
                          }
                          disabled={busy}
                          className="min-w-32 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-200 outline-none transition focus:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Role for ${member.username}`}
                        >
                          {roles.map((role) => (
                            <option key={role.id} value={role.id}>
                              {role.name}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => onRequestRemove(member)}
                          disabled={busy}
                          className="inline-flex items-center justify-center rounded-lg border border-red-500/20 px-3.5 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {removing ? "Removing..." : "Remove"}
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300">
                        {member.role_name}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
