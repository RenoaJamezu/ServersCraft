
import { ChevronDown } from "lucide-react";

import type { AuditLogRecord } from "../hooks/useAuditLogs";
import {
  formatAuditAction,
  formatAuditDate,
} from "../utils/auditLogHelpers";

const FIELD_LABELS: Record<string, string> = {
  amount: "Amount",
  currency: "Currency",
  payment_method: "Payment method",
  checkout_type: "Checkout type",
  rejection_reason: "Rejection reason",
  offer_name_snapshot: "Offer",
  offer_type_snapshot: "Offer type",
  beneficiary_minecraft_username_snapshot: "Beneficiary",
  player_minecraft_username_snapshot: "Player",
  payer_minecraft_username: "Payer",
  quantity_snapshot: "Quantity",
  total_price_snapshot: "Item total",
  buyer_input_snapshot: "Buyer input",
  status: "Status",
  payment_status: "Payment status",
  player_status: "Player status",
  game_access_status: "Game access",
  game_access_reason: "Access change reason",
  membership_started_at: "Membership started",
  paid_through: "Paid through",
  membership_is_lifetime: "Lifetime membership",
  reviewed_at: "Reviewed at",
  minecraft_username: "Minecraft username",
  minecraft_edition: "Minecraft edition",
  discord_username: "Discord username",
  role: "Role",
  old_role: "Previous role",
  new_role: "New role",
};

function formatLabel(key: string) {
  return (
    FIELD_LABELS[key] ||
    key
      .replace(/_snapshot$/, "")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (character) => character.toUpperCase())
  );
}

function formatValue(value: unknown, key?: string): string {
  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  if (typeof value === "boolean") {
    if (key === "membership_is_lifetime") {
      return value ? "Lifetime" : "No";
    }

    return value ? "Yes" : "No";
  }

  if (typeof value === "number") {
    return value.toLocaleString();
  }

  if (typeof value === "string") {
    const normalized = value.toLowerCase();

    const knownValues: Record<string, string> = {
      pending: "Pending",
      approved: "Approved",
      rejected: "Rejected",
      active: "Active",
      inactive: "Inactive",
      banned: "Banned",
      whitelisted: "Whitelisted",
      revoked: "Revoked",
      blocked: "Blocked",
      membership_expired: "Membership expired",
      owner_revoked: "Removed by owner",
      player_banned: "Player banned",
      legacy_revoked: "Previous access revocation",
      paid: "Paid",
      unpaid: "Unpaid",
      comped: "Complimentary",
      java: "Java Edition",
      bedrock: "Bedrock Edition",
      offer_checkout: "Offer checkout",
      membership: "Membership",
      subscription: "Subscription",
      perk: "Perk",
      product: "Product",
    };

    if (knownValues[normalized]) {
      return knownValues[normalized];
    }

    if (
      key?.includes("_at") ||
      key?.includes("_through") ||
      key?.includes("_date")
    ) {
      const date = new Date(value);

      if (!Number.isNaN(date.getTime())) {
        return new Intl.DateTimeFormat(undefined, {
          dateStyle: "medium",
          timeStyle: key.includes("_at") ? "short" : undefined,
        }).format(date);
      }
    }

    return value;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === "object" && item !== null
          ? Object.entries(item)
            .map(([itemKey, itemValue]) =>
              `${formatLabel(itemKey)}: ${formatValue(itemValue, itemKey)}`,
            )
            .join(" · ")
          : formatValue(item),
      )
      .join("; ");
  }

  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(
        ([nestedKey, nestedValue]) =>
          `${formatLabel(nestedKey)}: ${formatValue(nestedValue, nestedKey)}`,
      )
      .join(" · ");
  }

  return String(value);
}

function formatPaymentAmount(
  amount: unknown,
  currency: unknown,
): string | null {
  if (amount === null || amount === undefined || amount === "") {
    return null;
  }

  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return String(amount);
  }

  const currencyCode =
    typeof currency === "string" && currency.trim()
      ? currency.trim().toUpperCase()
      : null;

  if (!currencyCode) {
    return numericAmount.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode,
    }).format(numericAmount);
  } catch {
    return `${currencyCode} ${numericAmount.toFixed(2)}`;
  }
}

function hasValues(value: Record<string, unknown> | null) {
  return Boolean(value && Object.keys(value).length > 0);
}

function DetailField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-1 break-words text-sm text-zinc-200">{children}</p>
    </div>
  );
}

function MetadataFields({
  metadata,
}: {
  metadata: Record<string, unknown>;
}) {
  const entries = Object.entries(metadata);
  const amount = metadata.amount;
  const currency = metadata.currency;
  const formattedAmount = formatPaymentAmount(amount, currency);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {formattedAmount && (
        <DetailField label="Amount paid">
          <span className="font-semibold text-emerald-300">
            {formattedAmount}
          </span>
        </DetailField>
      )}

      {entries.map(([key, value]) => {
        if (key === "amount" || key === "currency") return null;

        return (
          <DetailField key={key} label={formatLabel(key)}>
            {formatValue(value, key)}
          </DetailField>
        );
      })}
    </div>
  );
}

function ChangeDetails({
  oldData,
  newData,
}: {
  oldData: Record<string, unknown>;
  newData: Record<string, unknown>;
}) {
  const keys = Array.from(
    new Set([...Object.keys(oldData), ...Object.keys(newData)]),
  ).filter((key) => {
    return (
      JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])
    );
  });

  if (keys.length === 0) return null;

  return (
    <div className="space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Changes made
      </h4>

      <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-950/60">
        {keys.map((key) => {
          const hasPrevious = key in oldData;
          const hasCurrent = key in newData;

          return (
            <div
              key={key}
              className="grid grid-cols-1 gap-2 px-3 py-3 sm:grid-cols-[minmax(110px,0.7fr)_minmax(0,2fr)] sm:items-center"
            >
              <p className="text-xs font-medium text-zinc-400">
                {formatLabel(key)}
              </p>

              <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                {hasPrevious ? (
                  <span className="break-words text-zinc-500">
                    {formatValue(oldData[key], key)}
                  </span>
                ) : (
                  <span className="text-zinc-600">Not set</span>
                )}

                <span className="text-zinc-600" aria-hidden="true">
                  →
                </span>

                {hasCurrent ? (
                  <span className="break-words font-medium text-emerald-300">
                    {formatValue(newData[key], key)}
                  </span>
                ) : (
                  <span className="text-zinc-500">Removed</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AuditLogItem({
  log,
  expanded,
  onToggle,
}: {
  log: AuditLogRecord;
  expanded: boolean;
  onToggle: () => void;
}) {
  const hasMetadata = hasValues(log.metadata);
  const hasOldData = hasValues(log.old_data);
  const hasNewData = hasValues(log.new_data);
  const hasChanges = hasOldData || hasNewData;
  const hasDetails = hasMetadata || hasChanges;

  const isPayment = log.action.startsWith("payment.");
  const isRejected = log.action === "payment.rejected";

  return (
    <article className="border-b border-zinc-800 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={`audit-log-details-${log.id}`}
        className="flex w-full flex-col gap-3 p-5 text-left transition hover:bg-zinc-800/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
            {formatAuditAction(log.action)}
          </span>

          <time dateTime={log.created_at} className="text-xs text-zinc-500">
            {formatAuditDate(log.created_at)}
          </time>
        </div>

        <p className="text-sm font-medium leading-6 text-zinc-200">
          {log.summary || formatAuditAction(log.action)}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
          <span>
            {isPayment ? "Player" : "Target"}:{" "}
            <span className="text-zinc-300">
              {log.target_username || "Unknown player"}
            </span>
          </span>

          <span>
            Actor:{" "}
            <span className="text-zinc-300">
              {log.actor_username || "System / Unknown"}
            </span>
          </span>

          {log.entity_type && (
            <span>
              Record:{" "}
              <span className="text-zinc-300">
                {log.entity_type}
                {log.entity_id ? ` · ${log.entity_id}` : ""}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-600">
            Event #{log.id}
          </span>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400">
            {hasDetails
              ? expanded
                ? "Hide details"
                : "View details"
              : "No additional details"}
            <ChevronDown
              size={14}
              className={`transition-transform ${expanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </span>
        </div>
      </button>

      {expanded && (
        <div
          id={`audit-log-details-${log.id}`}
          className="space-y-5 border-t border-zinc-800 bg-zinc-950/40 p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailField label={isPayment ? "Player" : "Target"}>
              {log.target_username || "Unknown"}
            </DetailField>

            <DetailField label="Performed by">
              {log.actor_username || "System / Unknown"}
            </DetailField>

            {isPayment && (
              <DetailField label="Payment result">
                {isRejected ? "Rejected" : "Approved"}
              </DetailField>
            )}

            <DetailField label="Date and time">
              {formatAuditDate(log.created_at)}
            </DetailField>
          </div>

          {hasMetadata && (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {isPayment ? "Payment details" : "Additional details"}
              </h4>

              <MetadataFields metadata={log.metadata!} />
            </div>
          )}

          {hasChanges && (
            <ChangeDetails
              oldData={log.old_data ?? {}}
              newData={log.new_data ?? {}}
            />
          )}

          {!hasDetails && (
            <p className="text-sm text-zinc-500">
              No additional information was recorded for this event.
            </p>
          )}
        </div>
      )}
    </article>
  );
}
