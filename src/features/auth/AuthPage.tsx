
import { useState, type FormEvent } from "react";
import {
  Blocks,
  House,
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  LoaderCircle,
  LogIn,
  UserPlus,
} from "lucide-react";
import {
  Link,
  useLocation,
  useNavigate,
  type Location as RouterLocation,
} from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { ThemeToggle } from "../../components/ui";

const inputClass =
  "h-11 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15";

type AuthLocationState = {
  from?: RouterLocation;
};

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isRegister = location.pathname === "/register";

  const { signIn, signUp } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const authState = location.state as AuthLocationState | null;
  const destination = authState?.from;

  const redirectPath =
    destination?.pathname &&
      destination.pathname.startsWith("/") &&
      !destination.pathname.startsWith("//") &&
      destination.pathname !== "/login" &&
      destination.pathname !== "/register"
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : "/dashboard";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    if (submitting) return;

    if (isRegister) {
      const normalizedUsername = username.trim();
      const normalizedEmail = email.trim().toLowerCase();

      if (!/^[A-Za-z0-9_]{3,20}$/.test(normalizedUsername)) {
        setError(
          "Username must be 3–20 characters and contain only letters, numbers, or underscores.",
        );
        return;
      }

      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Your passwords do not match.");
        return;
      }

      setSubmitting(true);

      try {
        const hasSession = await signUp({
          username: normalizedUsername,
          email: normalizedEmail,
          password,
        });

        if (hasSession) {
          navigate(redirectPath, { replace: true });
        } else {
          setSuccessMessage(
            `Your account was created. Please check ${normalizedEmail} for the confirmation email before signing in.`,
          );
          setPassword("");
          setConfirmPassword("");
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to create your account. Please try again.",
        );
      } finally {
        setSubmitting(false);
      }

      return;
    }

    if (!identifier.trim() || !password) {
      setError("Enter your username or email and password.");
      return;
    }

    setSubmitting(true);

    try {
      await signIn(identifier.trim(), password);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid username/email or password.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-10 text-white">
      <div className="fixed right-4 top-4 z-40 flex items-center gap-2">
        <Link
          to="/"
          aria-label="Go to Home"
          title="Home"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-200 transition-colors outline-none hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-emerald-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          <House size={19} aria-hidden />
        </Link>
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <Link
          to="/"
          aria-label="ServersCraft home"
          className="mb-8 block text-center text-inherit no-underline transition hover:opacity-90"
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10">
            <Blocks className="h-7 w-7 text-emerald-400" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight">ServersCraft</h1>
          <p className="mt-2 text-sm text-zinc-500">
            Manage your Minecraft server community.
          </p>
        </Link>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl shadow-black/40 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold">
              {isRegister ? "Create your account" : "Welcome Back"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {isRegister
                ? "Create an account to start managing your servers."
                : "Sign in to continue to your workspace."}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"
            >
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mb-5 flex gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300"
            >
              <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{successMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister ? (
              <>
                <div>
                  <label
                    htmlFor="username"
                    className="mb-2 block text-sm font-medium text-zinc-300"
                  >
                    Username
                  </label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    minLength={3}
                    maxLength={20}
                    pattern="[A-Za-z0-9_]{3,20}"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="YourUsername"
                    className={inputClass}
                  />
                  <p className="mt-1.5 text-xs text-zinc-600">
                    3–20 characters. Letters, numbers, and underscores only.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-zinc-300"
                  >
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>
              </>
            ) : (
              <div>
                <label
                  htmlFor="identifier"
                  className="mb-2 block text-sm font-medium text-zinc-300"
                >
                  Username or email
                </label>
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="Enter your username or email"
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  required
                  minLength={isRegister ? 8 : undefined}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-4 text-zinc-500 transition hover:text-emerald-400"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {isRegister && (
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium text-zinc-300"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Re-enter your password"
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    className="absolute inset-y-0 right-0 flex items-center px-4 text-zinc-500 transition hover:text-emerald-400"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : isRegister ? (
                <UserPlus className="h-4 w-4" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              {submitting
                ? "Please wait..."
                : isRegister
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          <div className="mt-6 border-t border-zinc-800 pt-5 text-center text-sm text-zinc-500">
            {isRegister ? (
              <>
                Already have an account?{" "}
                <Link
                  to="/login"
                  state={location.state}
                  className="font-medium text-emerald-400 transition hover:text-emerald-300"
                >
                  Sign in
                </Link>
              </>
            ) : (
              <>
                Don't have an account?{" "}
                <Link
                  to="/register"
                  state={location.state}
                  className="font-medium text-emerald-400 transition hover:text-emerald-300"
                >
                  Create one
                </Link>
              </>
            )}
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-zinc-600">
          ServersCraft · Minecraft community management
        </p>
      </div>
    </main>
  );
}
