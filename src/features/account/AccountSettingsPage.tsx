import { useEffect, useState, type FormEvent } from "react";
import {
  Check,
  ChevronRight,
  CircleUserRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Monitor,
  Moon,
  Pencil,
  Palette,
  Save,
  ShieldCheck,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme, type ThemePreference } from "../../contexts/ThemeContext";
import { supabase } from "../../utils/supabase";
import Skeleton from "../../components/ui/Skeleton";
import ToggleButton from "../../components/ui/ToggleButton";
import { CONTENT_CONTAINER_X_CLASS_NAME } from "../../constants/layout";

const themeOptions: {
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export default function AccountSettingsPage() {
  const { user, updateUsername } = useAuth();
  const { preference, setPreference } = useTheme();

  const [currentUsername, setCurrentUsername] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .single();

      if (!mounted) return;

      if (profileError) {
        console.error("Unable to load account profile:", profileError.message);
        setError("Unable to load your account information. Please try again.");
      } else {
        setCurrentUsername(data.username);
        setUsernameInput(data.username);
      }

      setLoading(false);
    }

    void loadProfile();

    return () => {
      mounted = false;
    };
  }, [user]);

  function startEditing() {
    setUsernameInput(currentUsername);
    setError("");
    setSuccess("");
    setEditing(true);
  }

  function cancelEditing() {
    setUsernameInput(currentUsername);
    setError("");
    setEditing(false);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedUsername = usernameInput.trim();

    if (!/^[A-Za-z0-9_]{3,20}$/.test(normalizedUsername)) {
      setError(
        "Username must be 3–20 characters and contain only letters, numbers, and underscores.",
      );
      return;
    }

    if (normalizedUsername === currentUsername) {
      setEditing(false);
      setError("");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updatedUsername = await updateUsername(normalizedUsername);

      setCurrentUsername(updatedUsername);
      setUsernameInput(updatedUsername);
      setEditing(false);
      setSuccess("Your username has been updated successfully.");
    } catch (error) {
      console.error("Unable to update username:", error);

      const message =
        error instanceof Error ? error.message : "Something went wrong.";

      if (
        message.toLowerCase().includes("already taken") ||
        message.includes("23505")
      ) {
        setError("That username is already taken. Try another one.");
      } else {
        setError(message);
      }
    } finally {
      setSaving(false);
    }
  }

  const initials = currentUsername
    ? currentUsername.charAt(0).toUpperCase()
    : "?";

  return (
    <div className={`${CONTENT_CONTAINER_X_CLASS_NAME} space-y-7 pb-10`}>
      {/* Page heading */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
          <span>Personal workspace</span>
          <ChevronRight size={13} />
          <span className="text-emerald-400">Account Settings</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Account Settings
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Manage your profile and personal account information.
          </p>
        </div>
      </div>

      {/* Profile overview */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-emerald-400/[0.06] blur-3xl" />

        <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-2xl font-bold text-emerald-400">
            {loading ? <Skeleton className="h-8 w-8 rounded-lg" /> : initials}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Personal account
            </p>

            {loading ? (
              <Skeleton className="mt-1 h-6 w-40" />
            ) : (
              <h2 className="mt-1 truncate text-xl font-semibold text-white">
                {currentUsername || "Account"}
              </h2>
            )}

            <p className="mt-1 truncate text-sm text-zinc-400">
              {user?.email || "No email available"}
            </p>
          </div>

          <div className="flex w-fit items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-1.5 text-xs font-medium text-emerald-400">
            <ShieldCheck size={14} />
            Account profile
          </div>
        </div>
      </section>

      {/* Account information */}
      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/30">
        <div className="border-b border-zinc-800 px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300">
              <CircleUserRound size={19} />
            </div>

            <div>
              <h2 className="font-semibold text-white">Profile information</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Your identity across ServersCraft.
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-zinc-800">
          {/* Username */}
          <div className="grid gap-4 px-5 py-6 sm:grid-cols-[190px_1fr] sm:px-6">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-zinc-300">
                <UserRound size={15} className="text-zinc-500" />
                Username
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                Your public account identifier.
              </p>
            </div>

            <div className="min-w-0">
              {loading ? (
                <div className="max-w-lg space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-64" />
                </div>
              ) : editing ? (
                <form onSubmit={handleSave} className="max-w-lg space-y-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="account-username"
                      className="text-xs font-medium text-zinc-400"
                    >
                      New username
                    </label>

                    <div className="relative">
                      <input
                        id="account-username"
                        type="text"
                        value={usernameInput}
                        onChange={(event) =>
                          setUsernameInput(event.target.value)
                        }
                        maxLength={20}
                        minLength={3}
                        autoComplete="username"
                        autoFocus
                        disabled={saving}
                        placeholder="Enter a username"
                        className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition placeholder:text-zinc-500 hover:border-zinc-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                      />

                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs tabular-nums text-zinc-600">
                        {usernameInput.length}/20
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-zinc-500">
                      Use 3–20 characters with letters, numbers, or underscores.
                      You will also use this username to log in.
                    </p>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-500/20 bg-red-500/[0.06] px-4 py-3 text-sm text-red-400"
                    >
                      {error}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : (
                        <Save size={16} />
                      )}
                      {saving ? "Saving..." : "Save changes"}
                    </button>

                    <button
                      type="button"
                      onClick={cancelEditing}
                      disabled={saving}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-zinc-700 px-4 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <X size={16} />
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {currentUsername || "Unavailable"}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Used when signing in with your username.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={startEditing}
                    disabled={loading || !currentUsername}
                    className="inline-flex h-10 w-fit shrink-0 items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3.5 text-xs font-medium text-zinc-300 transition hover:border-emerald-400/40 hover:bg-emerald-400/[0.06] hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Pencil size={14} />
                    Edit username
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Email */}
          <div className="grid gap-4 px-5 py-6 sm:grid-cols-[190px_1fr] sm:px-6">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-zinc-300">
                <Mail size={15} className="text-zinc-500" />
                Email address
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                Your account email.
              </p>
            </div>

            <div className="min-w-0">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium text-zinc-300">
                    {user?.email || "No email available"}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Used for account authentication.
                  </p>
                </div>

                <div className="flex w-fit shrink-0 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-500">
                  <LockKeyhole size={13} />
                  Read only
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/30">
        <div className="border-b border-zinc-800 px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300">
              <Palette size={19} />
            </div>

            <div>
              <h2 className="font-semibold text-white">Appearance</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                System follows your device setting.
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 py-6 sm:px-6">
          <p className="text-sm font-medium text-zinc-300">Theme</p>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
            Choose how ServersCraft looks on this device.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {themeOptions.map(({ value, label, icon: Icon }) => (
              <ToggleButton
                key={value}
                pressed={preference === value}
                onClick={() => setPreference(value)}
              >
                <Icon size={16} />
                {label}
              </ToggleButton>
            ))}
          </div>
        </div>
      </section>

      {/* Feedback */}
      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3.5 text-sm text-emerald-400"
        >
          <Check size={17} className="mt-0.5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {!editing && error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/[0.06] px-4 py-3.5 text-sm text-red-400"
        >
          {error}
        </div>
      )}
    </div>
  );
}
