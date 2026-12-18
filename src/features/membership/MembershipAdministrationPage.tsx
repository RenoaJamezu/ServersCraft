import { useMemo, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { Crown } from "lucide-react";

import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import {
  getMembershipStatus,
  getTodayInTimezone,
} from "./utils/membershipHelpers";
import {
  useMembershipAdministration,
  type MembershipAdministrationPlayer,
  type MembershipDurationType,
} from "./hooks/useMembershipAdministration";

import MembershipAdministrationStats from "./components/administration/MembershipAdministrationStats";
import MembershipAdministrationFilters, {
  type AccountFilter,
  type MembershipExpiryFilter,
  type MembershipFilter,
  type SubscriptionExpiryFilter,
} from "./components/administration/MembershipAdministrationFilters";
import MembershipPlayerList from "./components/administration/MembershipPlayerList";
import GrantMembershipDialog from "./components/administration/GrantMembershipDialog";
import MembershipActionDialog, {
  type MembershipAction,
} from "./components/administration/MembershipActionDialog";
import IssuePlayerWarningDialog from "./components/administration/IssuePlayerWarningDialog";
import ConfirmDialog from "../../components/ui/ConfirmDialog";

type MembershipAdministrationOutletContext = {
  can: (permission: string) => boolean;
};

const EXPIRY_WINDOW_DAYS = 7;
const MILLISECONDS_PER_DAY = 86_400_000;

function parseDateOnly(date: string | null): number | null {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const [year, month, day] = date.split("-").map(Number);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return timestamp;
}

function isExpiringWithinSevenDays(
  expiryDate: string | null,
  today: string,
  includeToday = false,
): boolean {
  const expiry = parseDateOnly(expiryDate);
  const current = parseDateOnly(today);

  if (expiry === null || current === null) return false;

  const earliestExpiry = includeToday ? current : current + 1;
  const latestExpiry = current + EXPIRY_WINDOW_DAYS * MILLISECONDS_PER_DAY;

  return expiry >= earliestExpiry && expiry <= latestExpiry;
}

function isMembershipExpired(
  expiryDate: string | null,
  today: string,
): boolean {
  const expiry = parseDateOnly(expiryDate);
  const current = parseDateOnly(today);

  return expiry !== null && current !== null && expiry <= current;
}

function matchesMembershipFilter(
  filter: MembershipFilter,
  membershipLabel: string,
): boolean {
  switch (filter) {
    case "all":
      return true;
    case "active":
      return ["Active", "Comped", "Lifetime"].includes(membershipLabel);
    case "expired":
      return membershipLabel === "Expired";
    case "pending":
      return membershipLabel === "Payment pending";
    case "unpaid":
      return membershipLabel === "Unpaid";
    case "rejected":
      return membershipLabel === "Payment rejected";
  }
}

export default function MembershipAdministrationPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const { can } = useOutletContext<MembershipAdministrationOutletContext>();

  const canManage = can("membership.manage");
  const canManageWarnings = can("warnings.manage");
  const canViewWarnings = can("warnings.view") || canManageWarnings;

  const {
    server,
    players,
    subscriptions,
    warnings,
    loading,
    error,
    grantMembership,
    expireMembership,
    grantGameAccess,
    revokeGameAccess,
    banPlayer,
    unbanPlayer,
    createWarning,
    uploadWarningEvidence,
    removeWarningEvidence,
    dismissWarning,
    grantingMembership,
    expiringMembership,
    grantingGameAccess,
    revokingGameAccess,
    banningPlayer,
    unbanningPlayer,
    creatingWarning,
    uploadingWarningEvidence,
    removingWarningEvidence,
    dismissingWarning,
  } = useMembershipAdministration(serverId, canViewWarnings);

  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState<AccountFilter>("all");
  const [membershipFilter, setMembershipFilter] =
    useState<MembershipFilter>("all");
  const [membershipExpiryFilter, setMembershipExpiryFilter] =
    useState<MembershipExpiryFilter>("all");
  const [subscriptionExpiryFilter, setSubscriptionExpiryFilter] =
    useState<SubscriptionExpiryFilter>("all");

  const [membershipPlayer, setMembershipPlayer] =
    useState<MembershipAdministrationPlayer | null>(null);

  const [warningPlayer, setWarningPlayer] =
    useState<MembershipAdministrationPlayer | null>(null);

  const [warningToDismiss, setWarningToDismiss] = useState<string | null>(null);

  const [confirmation, setConfirmation] = useState<{
    action: MembershipAction;
    player: MembershipAdministrationPlayer;
  } | null>(null);

  const today = server ? getTodayInTimezone(server.timezone) : "";

  const busy =
    grantingMembership ||
    expiringMembership ||
    grantingGameAccess ||
    revokingGameAccess ||
    banningPlayer ||
    unbanningPlayer;

  const warningBusy =
    creatingWarning ||
    uploadingWarningEvidence ||
    removingWarningEvidence ||
    dismissingWarning;

  const subscriptionsByPlayer = useMemo(() => {
    const grouped = new Map<string, (typeof subscriptions)[number][]>();

    for (const subscription of subscriptions) {
      const existing = grouped.get(subscription.player_id) ?? [];
      existing.push(subscription);
      grouped.set(subscription.player_id, existing);
    }

    return grouped;
  }, [subscriptions]);

  const filteredPlayers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return players.filter((player) => {
      const matchesSearch =
        !normalizedSearch ||
        player.minecraft_username.toLowerCase().includes(normalizedSearch) ||
        (player.discord_username ?? "")
          .toLowerCase()
          .includes(normalizedSearch);

      if (!matchesSearch) return false;

      if (accountFilter !== "all" && player.status !== accountFilter) {
        return false;
      }

      const membership = getMembershipStatus(player, today);

      if (!matchesMembershipFilter(membershipFilter, membership.label)) {
        return false;
      }

      let matchesMembershipExpiry = true;

      switch (membershipExpiryFilter) {
        case "expiring":
          matchesMembershipExpiry =
            !player.membership_is_lifetime &&
            isExpiringWithinSevenDays(player.paid_through, today);
          break;

        case "expired":
          matchesMembershipExpiry =
            !player.membership_is_lifetime &&
            isMembershipExpired(player.paid_through, today);
          break;

        case "lifetime":
          matchesMembershipExpiry = player.membership_is_lifetime;
          break;
      }

      if (!matchesMembershipExpiry) return false;

      const playerSubscriptions = subscriptionsByPlayer.get(player.id) ?? [];

      switch (subscriptionExpiryFilter) {
        case "expiring":
          return playerSubscriptions.some((subscription) =>
            isExpiringWithinSevenDays(subscription.expires_at, today, true),
          );

        case "none":
          return playerSubscriptions.length === 0;

        default:
          return true;
      }
    });
  }, [
    players,
    subscriptionsByPlayer,
    search,
    accountFilter,
    membershipFilter,
    membershipExpiryFilter,
    subscriptionExpiryFilter,
    today,
  ]);

  const stats = useMemo(
    () => ({
      total: players.length,
      active: players.filter((player) => player.status === "active").length,
      inactive: players.filter((player) => player.status === "inactive").length,
      banned: players.filter((player) => player.status === "banned").length,
    }),
    [players],
  );

  async function handleMembershipGrant(
    durationType: MembershipDurationType,
    durationValue?: number,
  ) {
    if (!canManage || !membershipPlayer) return;

    try {
      await grantMembership(membershipPlayer.id, durationType, durationValue);
      setMembershipPlayer(null);
    } catch {
      // The mutation hook already displays the error toast.
    }
  }

  async function handleActionConfirm() {
    if (!canManage || !confirmation) return;

    const { action, player } = confirmation;

    try {
      switch (action) {
        case "expire":
          await expireMembership(player.id);
          break;
        case "grant-access":
          await grantGameAccess(player.id);
          break;
        case "revoke-access":
          await revokeGameAccess(player.id);
          break;
        case "ban":
          await banPlayer(player.id);
          break;
        case "unban":
          await unbanPlayer(player.id);
          break;
      }

      setConfirmation(null);
    } catch {
      // The mutation hook already displays the error toast.
    }
  }

  async function handleWarningCreate(
    reason: string,
    description: string,
    evidenceFiles: File[],
  ) {
    if (!canManageWarnings || !warningPlayer) return;

    let warningCreated = false;

    try {
      const warningId = await createWarning(
        warningPlayer.id,
        reason,
        description,
      );

      warningCreated = true;

      if (evidenceFiles.length > 0) {
        await uploadWarningEvidence(warningId, evidenceFiles);
      }

      setWarningPlayer(null);
    } catch {
      // The warning itself cannot be rolled back after creation.
      // Close the dialog to prevent duplicate warning creation.
      if (warningCreated) {
        setWarningPlayer(null);
      }
    }
  }

  async function handleWarningDismiss() {
    if (!canManageWarnings || !warningToDismiss) return;

    try {
      await dismissWarning(warningToDismiss);
      setWarningToDismiss(null);
    } catch {
      // The mutation hook already displays the error toast.
    }
  }

  async function handleWarningEvidenceRemove(evidenceId: string) {
    if (!canManageWarnings) return;

    await removeWarningEvidence(evidenceId);
  }

  if (loading) {
    return (
      <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
        <div className="space-y-5">
          <div className="h-4 w-48 animate-pulse rounded bg-zinc-800" />
          <div className="h-9 w-64 animate-pulse rounded bg-zinc-800" />
          <div className="h-4 w-full max-w-lg animate-pulse rounded bg-zinc-800" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40"
            />
          ))}
        </div>

        <div className="h-11 animate-pulse rounded-lg bg-zinc-800" />

        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-72 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/40"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !server) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="font-semibold text-red-400">
            Unable to load membership administration
          </h2>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "This server is unavailable."}
          </p>

          <Link
            to={serverId ? `/servers/${serverId}` : "/dashboard"}
            className="mt-5 inline-flex items-center rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
          >
            Back to server
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link
            to={`/servers/${server.id}`}
            className="max-w-[220px] truncate transition hover:text-zinc-300"
          >
            {server.name}
          </Link>

          <span aria-hidden="true">/</span>

          <span aria-current="page" className="text-zinc-300">
            Membership administration
          </span>
        </nav>

        <div className="border-b border-zinc-800 pb-6">
          <div className="flex items-center gap-2">
            <Crown
              size={18}
              className="shrink-0 text-emerald-400"
              aria-hidden="true"
            />

            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Membership administration
            </h1>
          </div>

          <p className="mt-2 text-sm leading-7 text-zinc-400">
            Manage player memberships, Minecraft game access, account status,
            and warnings for {server.name}.
          </p>
        </div>
      </div>

      <MembershipAdministrationStats stats={stats} />

      <MembershipAdministrationFilters
        search={search}
        onSearchChange={setSearch}
        accountFilter={accountFilter}
        onAccountFilterChange={setAccountFilter}
        membershipFilter={membershipFilter}
        onMembershipFilterChange={setMembershipFilter}
        membershipExpiryFilter={membershipExpiryFilter}
        onMembershipExpiryFilterChange={setMembershipExpiryFilter}
        subscriptionExpiryFilter={subscriptionExpiryFilter}
        onSubscriptionExpiryFilterChange={setSubscriptionExpiryFilter}
      />

      <MembershipPlayerList
        players={filteredPlayers}
        subscriptions={subscriptions}
        warnings={canViewWarnings ? warnings : []}
        totalPlayers={players.length}
        today={today}
        timezone={server.timezone}
        busy={busy}
        warningBusy={warningBusy}
        canManage={canManage}
        canViewWarnings={canViewWarnings}
        canManageWarnings={canManageWarnings}
        onGrantMembership={setMembershipPlayer}
        onPlayerAction={(action, player) => {
          if (!canManage) return;
          setConfirmation({ action, player });
        }}
        onIssueWarning={(player) => {
          if (!canManageWarnings) return;
          setWarningPlayer(player);
        }}
        onDismissWarning={(warningId) => {
          if (!canManageWarnings) return;
          setWarningToDismiss(warningId);
        }}
        onRemoveWarningEvidence={handleWarningEvidenceRemove}
      />

      {canManage && membershipPlayer && (
        <GrantMembershipDialog
          player={membershipPlayer}
          busy={grantingMembership}
          onCancel={() => {
            if (!grantingMembership) setMembershipPlayer(null);
          }}
          onConfirm={handleMembershipGrant}
        />
      )}

      {canManage && confirmation && (
        <MembershipActionDialog
          action={confirmation.action}
          player={confirmation.player}
          busy={busy}
          onCancel={() => {
            if (!busy) setConfirmation(null);
          }}
          onConfirm={handleActionConfirm}
        />
      )}

      {canManageWarnings && warningPlayer && (
        <IssuePlayerWarningDialog
          player={warningPlayer}
          busy={warningBusy}
          onCancel={() => {
            if (!warningBusy) setWarningPlayer(null);
          }}
          onConfirm={handleWarningCreate}
        />
      )}

      {canManageWarnings && warningToDismiss && (
        <ConfirmDialog
          title="Dismiss warning"
          description="This warning will remain in the player's warning history, but it will be marked as dismissed. This action does not delete the warning."
          confirmLabel="Dismiss warning"
          cancelLabel="Cancel"
          busy={dismissingWarning}
          onCancel={() => {
            if (!dismissingWarning) setWarningToDismiss(null);
          }}
          onConfirm={handleWarningDismiss}
        />
      )}
    </div>
  );
}
