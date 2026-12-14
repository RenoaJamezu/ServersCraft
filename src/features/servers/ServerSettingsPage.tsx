import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Link2,
  Pencil,
  Plus,
  Save,
  Settings,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button, Input, Switch, Textarea } from "../../components/ui";
import Skeleton from "../../components/ui/Skeleton";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import ApplicationQuestionsEditor from "./components/ApplicationQuestionsEditor";
import MembershipFeeForm from "./components/MembershipFeeForm";
import PaymentMethodsManager from "./components/PaymentMethodsManager";
import {
  useServerSettings,
  type ServerContactPlatform,
} from "./hooks/useServerSettings";

const CONTACT_PLATFORMS: {
  value: ServerContactPlatform;
  label: string;
}[] = [
  { value: "discord", label: "Discord" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
  { value: "website", label: "Website" },
  { value: "other", label: "Other" },
  { value: "custom", label: "Custom" },
];

function SettingsSkeleton() {
  return (
    <div className={`${NARROW_PAGE_CLASS_NAME} space-y-6`}>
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

        <div className="flex items-center gap-3 border-b border-zinc-800 pb-6">
          <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-8 w-52 max-w-full" />
            <Skeleton className="h-4 w-full max-w-md" />
          </div>
        </div>
      </div>

      {Array.from({ length: 6 }).map((_, index) => (
        <section
          key={index}
          className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40"
        >
          <div className="border-b border-zinc-800 px-5 py-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="mt-2 h-4 w-full max-w-sm" />
          </div>

          <div className="space-y-5 p-4 sm:p-5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-10 w-full max-w-md rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        </section>
      ))}

      <Skeleton className="h-10 w-32 rounded-lg" />
    </div>
  );
}

function SettingsAccessError({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 text-center">
        <AlertCircle
          size={28}
          aria-hidden="true"
          className="mx-auto text-amber-400"
        />

        <h1 className="mt-4 text-lg font-semibold text-zinc-100">{title}</h1>

        <p className="mt-2 text-sm leading-6 text-zinc-400">{description}</p>

        <Link
          to={href}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {linkLabel}
        </Link>
      </div>
    </div>
  );
}

function ReadOnlyValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <div className="break-words rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2.5 text-sm leading-6 text-zinc-300">
        {value || "Not provided"}
      </div>
    </div>
  );
}

function SectionHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="border-b border-zinc-800 px-4 py-4 sm:px-5">
      <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-zinc-400">{description}</p>
    </div>
  );
}

export default function ServerSettingsPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const {
    server,
    serverName,
    serverDescription,
    monthlyFee,
    loading,
    saving,
    savingGeneralSettings,
    savingPaymentEnabled,
    savingVisibility,
    error,
    success,
    generalSettingsError,
    generalSettingsSuccess,
    paymentEnabledError,
    paymentEnabledSuccess,
    visibilityError,
    visibilitySuccess,
    canViewSettings,
    canManageSettings,
    isOwner,
    hasChanges,
    hasGeneralSettingsChanges,
    updateServerName,
    updateServerDescription,
    saveGeneralSettings,
    updateMonthlyFee,
    saveMonthlyFee,
    updatePaymentEnabled,
    updateServerVisibility,
    savingBanner,
    savingLogo,
    brandingError,
    brandingSuccess,
    saveBrandingImage,
    removeBrandingImage,
    contactLinks,
    contactLinksPending,
    contactLinksError,
    contactLinksSuccess,
    savingContactLinks,
    addContactLink,
    updateContactLink,
    removeContactLink,
    reorderContactLinks,
  } = useServerSettings(serverId);

  const [contactLabel, setContactLabel] = useState("");
  const [contactUrl, setContactUrl] = useState("");
  const [contactPlatform, setContactPlatform] =
    useState<ServerContactPlatform>("discord");
  const [editingContactId, setEditingContactId] = useState<string | null>(null);

  useEffect(() => {
    if (generalSettingsError) toast.error(generalSettingsError);
  }, [generalSettingsError]);

  useEffect(() => {
    if (generalSettingsSuccess) toast.success(generalSettingsSuccess);
  }, [generalSettingsSuccess]);

  useEffect(() => {
    if (paymentEnabledError) toast.error(paymentEnabledError);
  }, [paymentEnabledError]);

  useEffect(() => {
    if (paymentEnabledSuccess) toast.success(paymentEnabledSuccess);
  }, [paymentEnabledSuccess]);

  useEffect(() => {
    if (visibilityError) toast.error(visibilityError);
  }, [visibilityError]);

  useEffect(() => {
    if (visibilitySuccess) toast.success(visibilitySuccess);
  }, [visibilitySuccess]);

  useEffect(() => {
    if (brandingError) toast.error(brandingError);
  }, [brandingError]);

  useEffect(() => {
    if (brandingSuccess) toast.success(brandingSuccess);
  }, [brandingSuccess]);

  useEffect(() => {
    if (contactLinksError) toast.error(contactLinksError);
  }, [contactLinksError]);

  useEffect(() => {
    if (contactLinksSuccess) toast.success(contactLinksSuccess);
  }, [contactLinksSuccess]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  useEffect(() => {
    if (success) toast.success(success);
  }, [success]);

  if (loading) {
    return <SettingsSkeleton />;
  }

  if (!server) {
    return (
      <SettingsAccessError
        title="Unable to open settings"
        description={error || "This server is unavailable."}
        href="/dashboard"
        linkLabel="Back to dashboard"
      />
    );
  }

  if (!canViewSettings) {
    return (
      <SettingsAccessError
        title="Settings access required"
        description="You don't have permission to view this server's settings."
        href={`/servers/${server.id}`}
        linkLabel="Back to server"
      />
    );
  }

  const generalSettingsBusy =
    savingGeneralSettings || saving || savingPaymentEnabled || savingVisibility;

  const handleShare = async () => {
    if (!server.is_public) {
      toast.error("Make your server public before sharing it.");
      return;
    }

    const shareUrl = `${window.location.origin}/s/${server.slug}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Server link copied to clipboard.");
    } catch {
      toast.error("Failed to copy server link.");
    }
  };

  const handleBrandingUpload = (
    kind: "banner" | "logo",
    file: File | undefined,
    input: HTMLInputElement,
  ) => {
    if (!file) return;

    void saveBrandingImage(kind, file);
    input.value = "";
  };

  const resetContactForm = () => {
    setContactLabel("");
    setContactUrl("");
    setContactPlatform("discord");
    setEditingContactId(null);
  };

  const handleContactSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const input = {
      label: contactLabel.trim(),
      url: contactUrl.trim(),
      platform: contactPlatform,
    };

    if (editingContactId) {
      void updateContactLink(editingContactId, input);
    } else {
      void addContactLink(input);
    }

    resetContactForm();
  };

  const handleEditContact = (link: {
    id: string;
    label: string;
    url: string;
    platform: ServerContactPlatform;
  }) => {
    setEditingContactId(link.id);
    setContactLabel(link.label);
    setContactUrl(link.url);
    setContactPlatform(link.platform);
  };

  const handleReorderContact = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= contactLinks.length) return;

    const nextLinks = [...contactLinks];
    [nextLinks[index], nextLinks[nextIndex]] = [
      nextLinks[nextIndex],
      nextLinks[index],
    ];

    void reorderContactLinks(nextLinks.map((link) => link.id));
  };

  return (
    <div className={`${NARROW_PAGE_CLASS_NAME} space-y-6`}>
      <header className="space-y-5">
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
            Settings
          </span>
        </nav>

        <div className="flex flex-col gap-5 border-b border-zinc-800 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Settings
                size={18}
                aria-hidden="true"
                className="shrink-0 text-emerald-400"
              />
              <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                Server settings
              </h1>
            </div>

            <p className="mt-2 text-sm leading-7 text-zinc-400">
              {canManageSettings
                ? `Manage the details and configuration of ${server.name}.`
                : `View the details and configuration of ${server.name}.`}
            </p>
          </div>

          {server.is_public && (
            <Button
              type="button"
              onClick={() => void handleShare()}
              leftIcon={<Share2 size={16} aria-hidden="true" />}
            >
              Share server
            </Button>
          )}
        </div>

        {!canManageSettings && (
          <div className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
            <ShieldCheck
              size={18}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-emerald-400"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-zinc-200">
                Read-only access
              </p>
              <p className="mt-1 text-sm leading-6 text-zinc-400">
                You can view this server's settings, but you don't have the
                permission required to make changes.
              </p>
            </div>
          </div>
        )}
      </header>

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <SectionHeader
          title="General settings"
          description="Update your server's name and description."
        />

        <div className="space-y-6 p-4 sm:p-5">
          {canManageSettings ? (
            <>
              <div className="w-full max-w-md">
                <Input
                  id="server-name"
                  label="Server name"
                  type="text"
                  value={serverName}
                  onChange={(event) => updateServerName(event.target.value)}
                  maxLength={80}
                  disabled={generalSettingsBusy}
                  placeholder="Enter server name"
                  helperText="Must be between 2 and 80 characters."
                />
              </div>

              <div className="min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="server-description"
                    className="block text-sm font-medium text-zinc-300"
                  >
                    Description
                  </label>

                  <span className="shrink-0 text-xs tabular-nums text-zinc-500">
                    {serverDescription.length}/2000
                  </span>
                </div>

                <Textarea
                  id="server-description"
                  value={serverDescription}
                  onChange={(event) =>
                    updateServerDescription(event.target.value)
                  }
                  maxLength={2000}
                  rows={5}
                  disabled={generalSettingsBusy}
                  placeholder="Describe your Minecraft server..."
                  helperText="Optional. This description can help players understand your server."
                />
              </div>

              <div className="flex flex-col gap-3 border-t border-zinc-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-zinc-500">
                  Your server ID and URL will not change.
                </p>

                <Button
                  type="button"
                  onClick={() => void saveGeneralSettings()}
                  disabled={!hasGeneralSettingsChanges || generalSettingsBusy}
                  loading={savingGeneralSettings}
                  leftIcon={<Save size={16} aria-hidden="true" />}
                >
                  {savingGeneralSettings ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </>
          ) : (
            <div className="space-y-5">
              <ReadOnlyValue label="Server name" value={server.name} />
              <ReadOnlyValue
                label="Description"
                value={server.description ?? ""}
              />
              <p className="text-xs text-zinc-500">
                Your server ID and URL will not change.
              </p>
            </div>
          )}
        </div>
      </section>

      {isOwner && (
        <>
          <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
            <SectionHeader
              title="Server branding"
              description="Customize the banner and logo displayed on your server's public presence."
            />

            <div className="space-y-6 p-4 sm:p-5">
              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-medium text-zinc-200">
                    Server banner
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    A wide image works best. Recommended ratio: 16:9.
                  </p>
                </div>

                <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
                  {server.image_url ? (
                    <img
                      src={server.image_url}
                      alt={`${server.name} banner`}
                      className="aspect-video w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-video flex-col items-center justify-center gap-2 text-zinc-600">
                      <ImageIcon size={28} aria-hidden="true" />
                      <span className="text-sm">No banner uploaded</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-500 px-3.5 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-emerald-400 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
                    <Upload size={16} aria-hidden="true" />
                    {savingBanner
                      ? "Uploading..."
                      : server.image_url
                        ? "Replace banner"
                        : "Upload banner"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={savingBanner}
                      onChange={(event) =>
                        handleBrandingUpload(
                          "banner",
                          event.target.files?.[0],
                          event.currentTarget,
                        )
                      }
                    />
                  </label>

                  {server.image_url && (
                    <Button
                      type="button"
                      disabled={savingBanner}
                      onClick={() => void removeBrandingImage("banner")}
                      leftIcon={<Trash2 size={16} aria-hidden="true" />}
                    >
                      Remove banner
                    </Button>
                  )}
                </div>
              </div>

              <div className="border-t border-zinc-800 pt-6">
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-medium text-zinc-200">
                      Server logo
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-zinc-500">
                      A square image with a transparent background works well.
                    </p>
                  </div>

                  <div className="flex min-h-36 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 p-5">
                    {server.logo_url ? (
                      <img
                        src={server.logo_url}
                        alt={`${server.name} logo`}
                        className="h-32 w-32 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-zinc-600">
                        <ImageIcon size={28} aria-hidden="true" />
                        <span className="text-sm">No logo uploaded</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-500 px-3.5 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-emerald-400 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
                      <Upload size={16} aria-hidden="true" />
                      {savingLogo
                        ? "Uploading..."
                        : server.logo_url
                          ? "Replace logo"
                          : "Upload logo"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={savingLogo}
                        onChange={(event) =>
                          handleBrandingUpload(
                            "logo",
                            event.target.files?.[0],
                            event.currentTarget,
                          )
                        }
                      />
                    </label>

                    {server.logo_url && (
                      <Button
                        type="button"
                        disabled={savingLogo}
                        onClick={() => void removeBrandingImage("logo")}
                        leftIcon={<Trash2 size={16} aria-hidden="true" />}
                      >
                        Remove logo
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <p className="border-t border-zinc-800 pt-4 text-xs leading-5 text-zinc-500">
                Supported formats: JPEG, PNG and WebP. Maximum file size: 5 MB
                per image.
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
            <SectionHeader
              title="Contact & community links"
              description="Add the places where players can contact you or join your community."
            />

            <div className="space-y-5 p-4 sm:p-5">
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    id="contact-link-label"
                    label="Link label"
                    value={contactLabel}
                    onChange={(event) => setContactLabel(event.target.value)}
                    maxLength={60}
                    placeholder="e.g. Official Discord"
                    disabled={savingContactLinks}
                  />

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-link-platform"
                      className="block text-sm font-medium text-zinc-300"
                    >
                      Platform
                    </label>
                    <select
                      id="contact-link-platform"
                      value={contactPlatform}
                      onChange={(event) =>
                        setContactPlatform(
                          event.target.value as ServerContactPlatform,
                        )
                      }
                      disabled={savingContactLinks}
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-200 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {CONTACT_PLATFORMS.map((platform) => (
                        <option key={platform.value} value={platform.value}>
                          {platform.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <Input
                  id="contact-link-url"
                  label="URL"
                  type="url"
                  value={contactUrl}
                  onChange={(event) => setContactUrl(event.target.value)}
                  maxLength={2048}
                  placeholder="https://..."
                  disabled={savingContactLinks}
                  helperText="Include the full URL, starting with https://"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="submit"
                    disabled={
                      savingContactLinks ||
                      !contactLabel.trim() ||
                      !contactUrl.trim()
                    }
                    loading={savingContactLinks}
                    leftIcon={
                      editingContactId ? (
                        <Save size={16} aria-hidden="true" />
                      ) : (
                        <Plus size={16} aria-hidden="true" />
                      )
                    }
                  >
                    {editingContactId ? "Save link" : "Add link"}
                  </Button>

                  {editingContactId && (
                    <Button
                      type="button"
                      disabled={savingContactLinks}
                      onClick={resetContactForm}
                      leftIcon={<X size={16} aria-hidden="true" />}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>

              <div className="border-t border-zinc-800 pt-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-medium text-zinc-200">
                    Your links
                  </h3>
                  <span className="text-xs tabular-nums text-zinc-500">
                    {contactLinks.length}{" "}
                    {contactLinks.length === 1 ? "link" : "links"}
                  </span>
                </div>

                {contactLinksPending ? (
                  <div className="space-y-3">
                    <Skeleton className="h-16 w-full rounded-lg" />
                    <Skeleton className="h-16 w-full rounded-lg" />
                  </div>
                ) : contactLinks.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 px-4 py-8 text-center">
                    <Link2
                      size={24}
                      aria-hidden="true"
                      className="mx-auto text-zinc-600"
                    />
                    <p className="mt-2 text-sm font-medium text-zinc-300">
                      No contact links yet
                    </p>
                    <p className="mt-1 text-xs leading-5 text-zinc-500">
                      Add your Discord, website or other community links above.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {contactLinks.map((link, index) => (
                      <div
                        key={link.id}
                        className="flex flex-col gap-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-300">
                            <Link2 size={16} aria-hidden="true" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-zinc-200">
                              {link.label}
                            </p>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-xs text-zinc-500 transition hover:text-emerald-400"
                            >
                              <span className="truncate">{link.url}</span>
                              <ExternalLink
                                size={12}
                                aria-hidden="true"
                                className="shrink-0"
                              />
                            </a>
                            <p className="mt-1 text-[11px] capitalize text-zinc-600">
                              {link.platform}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Move ${link.label} up`}
                            title="Move up"
                            disabled={savingContactLinks || index === 0}
                            onClick={() => handleReorderContact(index, -1)}
                            className="rounded-md p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ArrowUp size={16} aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Move ${link.label} down`}
                            title="Move down"
                            disabled={
                              savingContactLinks ||
                              index === contactLinks.length - 1
                            }
                            onClick={() => handleReorderContact(index, 1)}
                            className="rounded-md p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ArrowDown size={16} aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Edit ${link.label}`}
                            title="Edit link"
                            disabled={savingContactLinks}
                            onClick={() => handleEditContact(link)}
                            className="rounded-md p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Delete ${link.label}`}
                            title="Delete link"
                            disabled={savingContactLinks}
                            onClick={() => {
                              void removeContactLink(link.id);
                              if (editingContactId === link.id) {
                                resetContactForm();
                              }
                            }}
                            className="rounded-md p-2 text-zinc-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <p className="border-t border-zinc-800 pt-4 text-xs leading-5 text-zinc-500">
                Links are managed independently from your server description.
                They can be displayed on your public server details page.
              </p>
            </div>
          </section>
        </>
      )}

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <SectionHeader
          title="Server visibility"
          description="Control whether new players can discover your server."
        />

        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {server.is_public ? (
                  <Eye
                    size={16}
                    aria-hidden="true"
                    className="text-emerald-400"
                  />
                ) : (
                  <EyeOff
                    size={16}
                    aria-hidden="true"
                    className="text-zinc-400"
                  />
                )}

                <span className="text-sm font-medium text-zinc-200">
                  {server.is_public
                    ? "Visible in Discover"
                    : "Hidden from Discover"}
                </span>
              </div>

              <p className="mt-1.5 max-w-lg text-sm leading-6 text-zinc-400">
                {server.is_public
                  ? "Players can find your server in Discover and submit join applications."
                  : "Your server is removed from Discover, and new players cannot submit join applications."}
              </p>
            </div>

            {canManageSettings && (
              <div className="shrink-0">
                <Switch
                  checked={server.is_public}
                  onChange={(checked) => void updateServerVisibility(checked)}
                  label="Show in Discover"
                  disabled={generalSettingsBusy}
                  loading={savingVisibility}
                />
              </div>
            )}
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3">
            <p className="text-xs leading-5 text-zinc-400">
              Hiding your server does not remove existing members or affect
              their access. You, your staff, and existing members can continue
              using the server.
            </p>
          </div>
        </div>
      </section>

      <ApplicationQuestionsEditor
        serverId={server.id}
        canManage={canManageSettings}
      />

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <SectionHeader
          title="Player payments"
          description="Control whether players can submit payments for available offers."
        />

        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    server.payment_enabled ? "bg-emerald-400" : "bg-zinc-500"
                  }`}
                />

                <span className="text-sm font-medium text-zinc-200">
                  {server.payment_enabled
                    ? "Payments enabled"
                    : "Payments disabled"}
                </span>
              </div>

              <p className="mt-1.5 max-w-lg text-sm leading-6 text-zinc-400">
                {server.payment_enabled
                  ? "Players can submit payments for available offers using your configured payment methods."
                  : "Players cannot submit payment requests while this setting is disabled."}
              </p>
            </div>

            {canManageSettings && (
              <div className="shrink-0">
                <Switch
                  checked={server.payment_enabled}
                  onChange={(checked) => void updatePaymentEnabled(checked)}
                  label="Enable player payments"
                  disabled={generalSettingsBusy}
                  loading={savingPaymentEnabled}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {canManageSettings ? (
        <MembershipFeeForm
          currentFee={server.monthly_fee}
          monthlyFee={monthlyFee}
          currencyCode={server.currency_code}
          saving={saving}
          error=""
          success=""
          hasChanges={hasChanges}
          onFeeChange={updateMonthlyFee}
          onSave={saveMonthlyFee}
        />
      ) : (
        <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <SectionHeader
            title="Membership fee"
            description="Current monthly membership fee."
          />

          <div className="p-4 sm:p-5">
            <p className="text-2xl font-bold tabular-nums text-white">
              {new Intl.NumberFormat(undefined, {
                style: "currency",
                currency: server.currency_code,
              }).format(server.monthly_fee)}
            </p>
          </div>
        </section>
      )}

      <PaymentMethodsManager
        serverId={server.id}
        canManage={canManageSettings}
      />

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <SectionHeader
          title="Important information"
          description="Things to know before changing your server configuration."
        />

        <div className="p-4 sm:p-5">
          <ul className="list-inside list-disc space-y-3 text-sm leading-6 text-zinc-400 marker:text-zinc-600">
            <li>
              New payment submissions use the currently configured offer price
              or membership fee.
            </li>
            <li>
              Disabling payments does not change existing offers, prices, or
              payment records.
            </li>
            <li>
              Previously approved payments keep their original payment
              snapshots.
            </li>
            <li>
              Setting the membership fee to zero does not automatically make
              paid offers free.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
