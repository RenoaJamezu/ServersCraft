import { useCallback, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CircleAlert, LoaderCircle, Plus } from "lucide-react";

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
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <LoaderCircle size={21} className="animate-spin text-emerald-400" />
          Loading players...
        </div>
      </div>
    );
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
          Your servers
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
