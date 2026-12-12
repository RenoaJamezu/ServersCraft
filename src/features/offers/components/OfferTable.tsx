
import { useState } from "react";
import {
  Clock3,
  CreditCard,
  Gift,
  Package,
  Pencil,
  Power,
  Tags,
} from "lucide-react";

import { Badge, Button, IconButton, Skeleton } from "../../../components/ui";

import type { ServerOffer } from "../utils/offerHelpers";
import {
  formatOfferPrice,
  getOfferDurationLabel,
  getOfferTypeLabel,
} from "../utils/offerHelpers";

type OfferTableProps = {
  offers: ServerOffer[];
  loading: boolean;
  saving: boolean;
  currencyCode: string;
  onEdit?: (offer: ServerOffer) => void;
  onToggleActive?: (offer: ServerOffer) => Promise<boolean>;
};

function getOfferIcon(offerType: ServerOffer["offer_type"]) {
  switch (offerType) {
    case "membership":
      return Package;
    case "perk":
      return Gift;
    case "product":
      return Tags;
    case "subscription":
      return CreditCard;
  }
}

export default function OfferTable({
  offers,
  loading,
  saving,
  currencyCode,
  onEdit,
  onToggleActive,
}: OfferTableProps) {
  const [togglingOfferId, setTogglingOfferId] = useState<string | null>(null);

  const canManageOffers = Boolean(onEdit && onToggleActive);

  async function handleToggle(offer: ServerOffer) {
    if (!onToggleActive || saving || togglingOfferId) return;

    setTogglingOfferId(offer.id);

    try {
      await onToggleActive(offer);
    } finally {
      setTogglingOfferId(null);
    }
  }

  if (loading) {
    return (
      <section
        aria-label="Loading offers"
        aria-busy="true"
        className="space-y-3"
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <article
            key={index}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-1 gap-3">
                <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />

                <div className="min-w-0 flex-1 space-y-3">
                  <Skeleton className="h-5 w-40 max-w-full" />
                  <Skeleton className="h-4 w-64 max-w-full" />
                  <Skeleton className="h-4 w-28" />
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Skeleton className="h-6 w-20" />
                {canManageOffers && (
                  <>
                    <Skeleton className="h-9 w-9 rounded-lg" />
                    <Skeleton className="h-9 w-24 rounded-lg" />
                  </>
                )}
              </div>
            </div>
          </article>
        ))}
      </section>
    );
  }

  if (offers.length === 0) {
    return (
      <section
        aria-label="Offers"
        className="rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 px-4 py-12 text-center"
      >
        <div
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/70"
        >
          <Tags className="h-6 w-6 text-zinc-500" />
        </div>

        <h3 className="mt-3 text-sm font-medium text-zinc-200">
          No offers found
        </h3>

        <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-zinc-500">
          {canManageOffers
            ? "Create a membership plan, perk, product, or subscription to give your players something they can purchase."
            : "There are currently no offers matching your filters."}
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Offers" className="space-y-3">
      {offers.map((offer) => {
        const Icon = getOfferIcon(offer.offer_type);
        const isToggling = togglingOfferId === offer.id;
        const hasDuration =
          offer.offer_type === "membership" ||
          offer.offer_type === "subscription";

        return (
          <article
            key={offer.id}
            className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700 sm:p-5"
          >
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 gap-3">
                <div
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300"
                >
                  <Icon size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="break-words font-medium text-zinc-100">
                      {offer.name}
                    </h3>

                    <Badge
                      variant={offer.is_active ? "success" : "neutral"}
                      icon={<Power size={12} aria-hidden="true" />}
                    >
                      {offer.is_active ? "Active" : "Disabled"}
                    </Badge>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                    <span>{getOfferTypeLabel(offer.offer_type)}</span>

                    {hasDuration && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock3 size={12} aria-hidden="true" />
                          {getOfferDurationLabel(offer)}
                        </span>
                      </>
                    )}
                  </div>

                  {offer.description && (
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-400">
                      {offer.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-3 border-t border-zinc-800/70 pt-3 sm:justify-end sm:border-0 sm:pt-0">
                <p className="whitespace-nowrap text-lg font-semibold tabular-nums tracking-tight text-zinc-100">
                  {formatOfferPrice(offer.price, currencyCode)}
                </p>

                {canManageOffers && (
                  <div className="flex items-center gap-2">
                    <IconButton
                      icon={<Pencil size={16} />}
                      label={`Edit ${offer.name}`}
                      variant="secondary"
                      size="md"
                      onClick={() => onEdit?.(offer)}
                      disabled={saving || Boolean(togglingOfferId)}
                    />

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-w-24"
                      onClick={() => void handleToggle(offer)}
                      disabled={saving || Boolean(togglingOfferId)}
                      loading={isToggling}
                      leftIcon={
                        !isToggling ? (
                          <Power size={14} aria-hidden="true" />
                        ) : undefined
                      }
                    >
                      {offer.is_active ? "Disable" : "Enable"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
