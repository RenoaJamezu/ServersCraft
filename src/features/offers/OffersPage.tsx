
import { useMemo, useState, type FormEvent } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { Package, Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../utils/supabase";
import { Button, PageError, Skeleton } from "../../components/ui";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";

import { useOffers } from "./hooks/useOffers";
import {
  createOfferFormValues,
  validateOffer,
  type OfferFormValues,
  type ServerOffer,
} from "./utils/offerHelpers";

import OfferDialog from "./components/OfferDialog";
import OfferFilters, {
  type OfferStatusFilter,
  type OfferTypeFilter,
} from "./components/OfferFilters";
import OfferStats from "./components/OfferStats";
import OfferTable from "./components/OfferTable";

type ServerInfo = {
  id: string;
  name: string;
  owner_user_id: string;
  currency_code: string | null;
};

type AppLayoutContext = {
  can: (permission: string) => boolean;
};

function OffersPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-16" />
        </nav>

        <div className="flex flex-col gap-5 border-b border-zinc-800 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Package
                size={18}
                aria-hidden="true"
                className="shrink-0 text-emerald-400"
              />
              <Skeleton className="h-8 w-32" />
            </div>
            <Skeleton className="mt-3 h-4 w-full max-w-lg" />
          </div>

          <Skeleton className="h-10 w-full rounded-lg sm:w-32" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-2 h-3 w-32" />
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <Skeleton className="h-4 w-28" />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Skeleton className="h-10 min-w-0 flex-1 rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-40" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-40" />
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-44" />
          </div>
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>

        <div className="space-y-3 p-5">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 p-4"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-3">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-full max-w-sm" />
                  <Skeleton className="h-4 w-28" />
                </div>
                <Skeleton className="h-9 w-32 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function OffersPage() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const { can } = useOutletContext<AppLayoutContext>();

  const canViewOffers = can("offers.view") || can("offers.manage");
  const canManageOffers = can("offers.manage");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<ServerOffer | null>(null);
  const [form, setForm] = useState<OfferFormValues>(() =>
    createOfferFormValues(),
  );
  const [formError, setFormError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<OfferTypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<OfferStatusFilter>("all");

  const {
    data: server,
    isPending: serverLoading,
    error: serverError,
  } = useQuery({
    queryKey: ["offers-page-server", serverId, user?.id],
    enabled: Boolean(serverId && user?.id),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ServerInfo> => {
      if (!serverId || !user?.id) {
        throw new Error("Server not found.");
      }

      const { data, error } = await supabase
        .from("servers")
        .select("id, name, owner_user_id, currency_code")
        .eq("id", serverId)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new Error(
          "This server could not be found or you don't have access.",
        );
      }

      return data as ServerInfo;
    },
  });

  const {
    offers,
    loading: offersLoading,
    saving,
    error: offersError,
    createOffer,
    updateOffer,
    setOfferActive,
  } = useOffers(canViewOffers ? serverId : undefined);

  const currencyCode = server?.currency_code || "PHP";

  const filteredOffers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return offers.filter((offer) => {
      if (typeFilter !== "all" && offer.offer_type !== typeFilter) {
        return false;
      }

      if (statusFilter === "active" && !offer.is_active) {
        return false;
      }

      if (statusFilter === "inactive" && offer.is_active) {
        return false;
      }

      if (!query) return true;

      return [offer.name, offer.description]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(query));
    });
  }, [offers, search, typeFilter, statusFilter]);

  function openCreateDialog() {
    if (!canManageOffers) return;

    setEditingOffer(null);
    setForm(createOfferFormValues());
    setFormError("");
    setDialogOpen(true);
  }

  function openEditDialog(offer: ServerOffer) {
    if (!canManageOffers) return;

    setEditingOffer(offer);
    setForm(createOfferFormValues(offer));
    setFormError("");
    setDialogOpen(true);
  }

  function closeDialog() {
    if (saving) return;

    setDialogOpen(false);
    setEditingOffer(null);
    setForm(createOfferFormValues());
    setFormError("");
  }

  function updateFormField<K extends keyof OfferFormValues>(
    field: K,
    value: OfferFormValues[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFormError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManageOffers) return;

    setFormError("");

    const validationErrors = validateOffer(form);
    const firstValidationError = Object.values(validationErrors).find(Boolean);

    if (firstValidationError) {
      setFormError(firstValidationError);
      return;
    }

    const saved = editingOffer
      ? await updateOffer(editingOffer.id, form)
      : await createOffer(form);

    if (!saved) return;

    setDialogOpen(false);
    setEditingOffer(null);
    setForm(createOfferFormValues());
    setFormError("");
  }

  if (serverLoading || !user) {
    return <OffersPageSkeleton />;
  }

  if (serverError || !server) {
    return (
      <PageError
        title="Unable to open offers"
        description={
          serverError instanceof Error
            ? serverError.message
            : "This server is unavailable."
        }
        backTo="/dashboard"
        backLabel="Back to dashboard"
      />
    );
  }

  if (!canViewOffers) {
    return (
      <PageError
        variant="access-denied"
        title="Permission required"
        description="Your assigned staff role does not have permission to view offers."
        backTo={`/servers/${server.id}`}
        backLabel="Back to server"
      />
    );
  }

  if (offersError) {
    return (
      <PageError
        title="Unable to load offers"
        description={offersError}
        backTo={`/servers/${server.id}`}
        backLabel="Back to server"
      />
    );
  }

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link to="/dashboard" className="transition hover:text-zinc-300">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            to={`/servers/${server.id}`}
            className="max-w-[180px] truncate transition hover:text-zinc-300"
          >
            {server.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-zinc-300">
            Offers
          </span>
        </nav>

        <div className="flex flex-col gap-5 border-b border-zinc-800 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Package
                size={18}
                aria-hidden="true"
                className="shrink-0 text-emerald-400"
              />
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
                Offers
              </h1>
            </div>

            <p className="mt-2 text-sm leading-7 text-zinc-400">
              {canManageOffers
                ? `Manage membership plans, perks, products, and subscriptions for ${server.name}.`
                : `View the membership plans, perks, products, and subscriptions for ${server.name}.`}
            </p>
          </div>

          {canManageOffers && (
            <Button
              type="button"
              onClick={openCreateDialog}
              disabled={saving}
              leftIcon={<Plus size={16} />}
            >
              Create offer
            </Button>
          )}
        </div>
      </div>

      <OfferStats offers={offers} loading={offersLoading} />

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="border-b border-zinc-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            {canManageOffers ? "Offer management" : "Available offers"}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {canManageOffers
              ? "Create and manage the offers available to your players."
              : "Review the offers configured for this server."}
          </p>
        </div>

        <div className="space-y-5 p-5">
          <OfferFilters
            search={search}
            typeFilter={typeFilter}
            statusFilter={statusFilter}
            onSearchChange={setSearch}
            onTypeFilterChange={setTypeFilter}
            onStatusFilterChange={setStatusFilter}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-4">
            <h3 className="text-sm font-medium text-zinc-200">Your offers</h3>

            {!offersLoading && (
              <span className="text-xs tabular-nums text-zinc-500">
                {filteredOffers.length} of {offers.length} offers
              </span>
            )}
          </div>

          <OfferTable
            offers={filteredOffers}
            loading={offersLoading}
            saving={saving}
            currencyCode={currencyCode}
            onEdit={canManageOffers ? openEditDialog : undefined}
            onToggleActive={
              canManageOffers
                ? (offer) => setOfferActive(offer.id, !offer.is_active)
                : undefined
            }
          />
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="border-b border-zinc-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            About offer types
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Understand what players receive when they purchase each offer.
          </p>
        </div>

        <div className="p-5">
          <ul className="space-y-4 text-sm leading-6 text-zinc-400">
            <li>
              <span className="font-medium text-zinc-200">Membership:</span>{" "}
              Grants Minecraft server membership for a fixed duration or
              lifetime after payment approval. Membership offers do not
              automatically renew.
            </li>

            <li>
              <span className="font-medium text-zinc-200">Perk:</span> A paid
              benefit or privilege, such as a custom title. It does not change
              the player&apos;s membership duration.
            </li>

            <li>
              <span className="font-medium text-zinc-200">Product:</span> A
              purchasable physical or digital item. Approved purchases are
              recorded for fulfillment.
            </li>

            <li>
              <span className="font-medium text-zinc-200">Subscription:</span> A
              separately managed service or benefit, such as Notify Me. Players
              make a one-time payment, and the benefit becomes active after
              owner approval for the configured duration. It does not grant
              Minecraft game access and does not automatically renew.
            </li>
          </ul>
        </div>
      </section>

      {dialogOpen && canManageOffers && (
        <OfferDialog
          editingOffer={editingOffer}
          form={form}
          saving={saving}
          formError={formError}
          onClose={closeDialog}
          onSubmit={handleSubmit}
          onUpdateForm={updateFormField}
        />
      )}
    </div>
  );
}
