
import { useCallback, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CircleAlert,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";

import { Button, Input } from "../../components/ui";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Skeleton from "../../components/ui/Skeleton";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import { toast } from "sonner";
import PlayerDialog from "./components/PlayerDialog";
import PlayerTable from "./components/PlayerTable";
import { usePlayers } from "./hooks/usePlayers";
import {
  createInitialFormValues,
  getErrorMessage,
  isDuplicatePlayerError,
  type PlayerFormValues,
  type PlayerRecord,
} from "./utils/playerHelpers";

function PlayersPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
      <div className="space-y-5 border-b border-zinc-800 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-12" />
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-8 w-36 sm:h-9 sm:w-44" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <Skeleton className="h-10 w-32 shrink-0 rounded-lg" />
        </div>
      </div>

      <section>
        <Skeleton className="mb-4 h-4 w-32" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-9 w-9 rounded-lg" />
              </div>
              <Skeleton className="mt-4 h-8 w-14" />
              <Skeleton className="mt-3 h-3 w-40 max-w-full" />
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-52 max-w-full" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg sm:max-w-xs" />
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900/70">
                <tr>
                  {["w-32", "w-32", "w-14", "w-14", "w-20"].map(
                    (width, index) => (
                      <th key={index} className="px-5 py-3.5">
                        <Skeleton className={`h-3 ${width}`} />
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="border-t border-zinc-800/70">
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-3 w-24" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-3 w-20" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-3 w-36" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Skeleton className="ml-auto h-8 w-14 rounded-lg" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-zinc-800/70 md:hidden">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-start gap-3 p-4">
                <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="mt-2 h-3 w-32 max-w-full" />
                  <Skeleton className="mt-2 h-3 w-28" />
                  <Skeleton className="mt-3 h-3 w-40 max-w-full" />
                  <Skeleton className="mt-3 h-8 w-20 rounded-lg" />
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-zinc-800 px-4 py-3">
            <Skeleton className="h-3 w-36" />
          </div>
        </div>
      </section>
    </div>
  );
}

export default function PlayersPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<PlayerRecord | null>(null);
  const [form, setForm] = useState<PlayerFormValues>(createInitialFormValues);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deletingPlayer, setDeletingPlayer] = useState<PlayerRecord | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const {
    server,
    players,
    filteredPlayers,
    canCreate,
    canUpdate,
    canDelete,
    loading,
    error,
    loadData,
    savePlayer,
    deletePlayer,
  } = usePlayers(serverId, search);

  function openCreateModal() {
    if (!canCreate) return;

    setEditingPlayer(null);
    setForm(createInitialFormValues());
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(player: PlayerRecord) {
    if (!canUpdate) return;

    setEditingPlayer(player);
    setForm({
      minecraft_username: player.minecraft_username,
      discord_username: player.discord_username ?? "",
      joined_at: player.joined_at,
      notes: player.notes ?? "",
    });
    setFormError("");
    setModalOpen(true);
  }

  const closeModal = useCallback(() => {
    if (saving) return;

    setModalOpen(false);
    setEditingPlayer(null);
    setFormError("");
  }, [saving]);

  function updateForm<K extends keyof PlayerFormValues>(
    field: K,
    value: PlayerFormValues[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!serverId) {
      setFormError("Invalid server address.");
      return;
    }

    if (editingPlayer ? !canUpdate : !canCreate) {
      setFormError("You don't have permission to perform this action.");
      return;
    }

    const minecraftUsername = form.minecraft_username.trim();
    const discordUsername = form.discord_username.trim();
    const notes = form.notes.trim();

    if (!minecraftUsername) {
      setFormError("Minecraft username is required.");
      return;
    }

    if (minecraftUsername.length > 32) {
      setFormError("Minecraft username cannot exceed 32 characters.");
      return;
    }

    if (discordUsername.length > 100) {
      setFormError("Discord username cannot exceed 100 characters.");
      return;
    }

    if (notes.length > 2000) {
      setFormError("Notes cannot exceed 2,000 characters.");
      return;
    }

    if (!form.joined_at) {
      setFormError("Join date is required.");
      return;
    }

    setSaving(true);
    setFormError("");

    const payload = {
      minecraft_username: minecraftUsername,
      discord_username: discordUsername || null,
      joined_at: form.joined_at,
      notes: notes || null,
    };

    try {
      await savePlayer(serverId, editingPlayer?.id ?? null, payload);

      setModalOpen(false);
      setEditingPlayer(null);
      toast.success(
        editingPlayer
          ? "Player updated successfully."
          : "Player added successfully.",
      );
    } catch (err) {
      console.error("Unable to save player:", err);

      if (isDuplicatePlayerError(err)) {
        setFormError("This Minecraft username already exists in this server.");
      } else {
        setFormError(getErrorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePlayer() {
    if (!serverId || !deletingPlayer || deleting || !canDelete) return;

    setDeleting(true);

    try {
      await deletePlayer(serverId, deletingPlayer.id);
      toast.success(
        `${deletingPlayer.minecraft_username} was removed from this server.`,
      );
      setDeletingPlayer(null);
    } catch (err) {
      console.error("Unable to delete player:", err);
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <PlayersPageSkeleton />;
  }

  if (error || !server) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 text-center sm:p-7">
          <CircleAlert className="mx-auto text-red-400" size={28} />

          <h1 className="mt-4 text-lg font-semibold text-zinc-100">
            Unable to load players
          </h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "This server is unavailable."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => void loadData()}
            >
              Try again
            </Button>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              <ArrowLeft size={16} />
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const hasManagementAccess = canCreate || canUpdate || canDelete;

  return (
    <>
      <div className={NARROW_PAGE_CLASS_NAME}>
        <div className="space-y-5 border-b border-zinc-800 pb-6">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
          >
            <Link
              to="/dashboard"
              className="transition hover:text-zinc-300"
            >
              Dashboard
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to={`/servers/${serverId}`}
              className="max-w-[220px] truncate transition hover:text-zinc-300"
            >
              {server.name}
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-zinc-300">
              Players
            </span>
          </nav>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Users
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-emerald-400"
                />
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
                  Players
                </h1>
              </div>

              <p className="mt-2 text-sm leading-7 text-zinc-400">
                Manage the Minecraft players registered on {server.name}.
              </p>
            </div>

            {canCreate && (
              <Button
                type="button"
                onClick={openCreateModal}
                leftIcon={<Plus size={17} />}
                className="shrink-0"
              >
                Add player
              </Button>
            )}
          </div>
        </div>

        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-zinc-200">
              Player overview
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-zinc-400">
                  Total players
                </p>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-300">
                  <Users size={17} aria-hidden="true" />
                </div>
              </div>

              <p className="mt-4 text-2xl font-semibold tabular-nums text-zinc-100">
                {players.length}
              </p>

              <p className="mt-2 text-xs text-zinc-500">
                Registered players on this server
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-zinc-400">
                  Your access
                </p>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
                  <ShieldCheck size={17} aria-hidden="true" />
                </div>
              </div>

              <p className="mt-4 text-lg font-semibold text-zinc-100">
                {hasManagementAccess ? "Player management" : "View only"}
              </p>

              <p className="mt-2 text-xs text-zinc-500">
                {hasManagementAccess
                  ? "You have access to one or more player actions"
                  : "You can view the player directory"}
              </p>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-zinc-100">
                Player directory
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                {filteredPlayers.length === players.length
                  ? `${players.length} registered ${players.length === 1 ? "player" : "players"
                  }`
                  : `${filteredPlayers.length} of ${players.length} players`}
              </p>
            </div>

            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search players..."
              aria-label="Search players"
              leftIcon={<Search size={17} />}
              containerClassName="w-full sm:max-w-xs"
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
            <PlayerTable
              players={filteredPlayers}
              totalPlayers={players.length}
              canCreate={canCreate}
              canUpdate={canUpdate}
              canDelete={canDelete}
              onAdd={openCreateModal}
              onEdit={openEditModal}
              onDelete={setDeletingPlayer}
            />
          </div>
        </section>
      </div>

      {modalOpen && (
        <PlayerDialog
          editingPlayer={editingPlayer}
          form={form}
          saving={saving}
          formError={formError}
          onClose={closeModal}
          onSubmit={handleSubmit}
          onUpdateForm={updateForm}
        />
      )}

      {deletingPlayer && canDelete && (
        <ConfirmDialog
          title="Delete player?"
          description={`This removes ${deletingPlayer.minecraft_username} from this server. Their approved and rejected payments, purchases, subscription history, and receipts will be preserved. This action cannot be undone.`}
          confirmLabel="Delete player"
          cancelLabel="Cancel"
          busy={deleting}
          variant="danger"
          icon={Trash2}
          onCancel={() => {
            if (!deleting) setDeletingPlayer(null);
          }}
          onConfirm={handleDeletePlayer}
        />
      )}
    </>
  );
}
