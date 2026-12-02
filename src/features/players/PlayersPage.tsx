import { useCallback, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CircleAlert, Plus } from "lucide-react";

import Skeleton from "../../components/ui/Skeleton";
import PlayerDialog from "./components/PlayerDialog";
import PlayerStats from "./components/PlayerStats";
import PlayerTable from "./components/PlayerTable";
import PlayerToolbar from "./components/PlayerToolbar";
import { usePlayers } from "./hooks/usePlayers";
import {
  createInitialFormValues,
  getErrorMessage,
  isDuplicatePlayerError,
  type PlayerFormValues,
  type PlayerRecord,
  type StatusFilter,
} from "./utils/playerHelpers";

function PlayersPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-2" />
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-3 w-2" />
        <Skeleton className="h-3 w-12" />
      </div>

      {/* Page heading */}
      <section className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Skeleton className="h-8 w-36 sm:h-9 sm:w-44" />
          <Skeleton className="mt-3 h-4 w-64 max-w-full" />
        </div>

        <Skeleton className="h-10 w-32 rounded-lg" />
      </section>

      {/* Player stats: 2 columns, 3 columns, then 5 columns */}
      <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
          >
            <Skeleton
              className={`h-3 ${index === 4 ? "w-32 max-w-full" : "w-24"}`}
            />
            <Skeleton className="mt-3 h-8 w-12" />
          </div>
        ))}
      </section>

      {/* Player toolbar and table */}
      <section className="mt-8 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
        <div className="flex flex-col gap-3 border-b border-zinc-800 p-4 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-10 w-full rounded-lg sm:max-w-xs" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-36" />
        </div>

        {/* Desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900/70">
              <tr>
                {["w-16", "w-16", "w-14", "w-14", "w-20", "w-14"].map(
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
                <tr key={index} className="border-t border-zinc-800">
                  <td className="px-5 py-4">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="mt-2 h-3 w-36" />
                  </td>

                  <td className="px-5 py-4">
                    <Skeleton className="h-3 w-24" />
                  </td>

                  <td className="px-5 py-4">
                    <Skeleton className="h-3 w-20" />
                  </td>

                  <td className="px-5 py-4">
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </td>

                  <td className="px-5 py-4">
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="mt-2 h-3 w-24" />
                  </td>

                  <td className="px-5 py-4 text-right">
                    <Skeleton className="ml-auto h-8 w-14 rounded-lg" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile player cards */}
        <div className="divide-y divide-zinc-800 md:hidden">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-start gap-3 p-4">
              <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>

                <Skeleton className="mt-2 h-3 w-32 max-w-full" />
                <Skeleton className="mt-2 h-3 w-28" />

                <div className="mt-3">
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="mt-2 h-3 w-28" />
                </div>

                <Skeleton className="mt-3 h-3 w-40 max-w-full" />
                <Skeleton className="mt-3 h-3 w-20" />
              </div>
            </div>
          ))}
        </div>

        {/* Table footer */}
        <div className="border-t border-zinc-800 px-4 py-3">
          <Skeleton className="h-3 w-36" />
        </div>
      </section>
    </div>
  );
}

export default function PlayersPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<PlayerRecord | null>(null);
  const [form, setForm] = useState<PlayerFormValues>(createInitialFormValues);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const {
    server,
    players,
    filteredPlayers,
    stats,
    loading,
    error,
    loadData,
    savePlayer,
  } = usePlayers(serverId, search, statusFilter);

  function openCreateModal() {
    setEditingPlayer(null);
    setForm(createInitialFormValues());
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(player: PlayerRecord) {
    setEditingPlayer(player);
    setForm({
      minecraft_username: player.minecraft_username,
      discord_username: player.discord_username ?? "",
      status: player.status,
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
      status: form.status,
      joined_at: form.joined_at,
      notes: notes || null,
    };

    try {
      await savePlayer(serverId, editingPlayer?.id ?? null, payload);

      setModalOpen(false);
      setEditingPlayer(null);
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

  if (loading) {
    return <PlayersPageSkeleton />;
  }

  if (error || !server) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-5">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 text-center">
          <CircleAlert className="mx-auto text-red-400" size={28} />

          <h1 className="mt-4 text-lg font-semibold">Unable to load players</h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "This server is unavailable."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
            >
              Try again
            </button>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
            >
              <ArrowLeft size={16} />
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <Link to="/dashboard" className="hover:text-white">
          Dashboard
        </Link>
        <span>/</span>
        <Link to={`/servers/${serverId}`} className="hover:text-white">
          {server.name}
        </Link>
        <span>/</span>
        <span className="text-zinc-300">Players</span>
      </div>

      <section className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Players
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Manage the Minecraft players in your server.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
        >
          <Plus size={17} />
          Add player
        </button>
      </section>

      <PlayerStats stats={stats} />

      <section className="mt-8 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
        <PlayerToolbar
          search={search}
          statusFilter={statusFilter}
          onSearchChange={setSearch}
          onStatusFilterChange={setStatusFilter}
        />

        <PlayerTable
          players={filteredPlayers}
          totalPlayers={players.length}
          onAdd={openCreateModal}
          onEdit={openEditModal}
        />
      </section>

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
    </div>
  );
}
