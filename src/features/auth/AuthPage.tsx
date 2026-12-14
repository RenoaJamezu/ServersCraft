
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
import "../landing/landing.css";
import "./auth.css";
import LandingFooter from "../landing/components/LandingFooter";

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
    <div className="lp-root auth-root">
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link to="/" className="lp-logo">
            <span className="lp-logo-icon">
              <Blocks size={22} strokeWidth={2.25} />
            </span>
            ServersCraft
          </Link>

          <div className="lp-nav-actions">
            <ThemeToggle />
            <Link
              to="/"
              aria-label="Home"
              className="lp-btn-secondary auth-nav-home"
            >
              <House size={18} aria-hidden />
              <span className="auth-nav-home-label">Home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="auth-main">
        <div className="lp-stars" aria-hidden />
        <div className="lp-cloud lp-cloud-1" aria-hidden />
        <div className="lp-cloud lp-cloud-2" aria-hidden />
        <div className="lp-cloud lp-cloud-3" aria-hidden />

        <div className="auth-stage">
            <div className="auth-card-wrap">
              <section className="auth-card" aria-labelledby="auth-form-title">
                <div className="lp-island-grass auth-card-grass" aria-hidden />

                <header className="auth-card-header">
                  <h1 id="auth-form-title" className="lp-pixel-title auth-card-title">
                    {isRegister ? "Create your account" : "Welcome Back"}
                  </h1>
                  <p className="auth-card-subtitle">
                    {isRegister
                      ? "Create an account to start managing your servers."
                      : "Sign in to continue to your workspace."}
                  </p>
                </header>

                {error && (
                  <div
                    role="alert"
                    className="auth-alert auth-alert-error"
                  >
                    <CircleAlert className="h-4 w-4" aria-hidden />
                    <p>{error}</p>
                  </div>
                )}

                {successMessage && (
                  <div
                    role="status"
                    className="auth-alert auth-alert-success"
                  >
                    <CircleCheck className="h-4 w-4" aria-hidden />
                    <p>{successMessage}</p>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="auth-form">
                  {isRegister ? (
                    <>
                      <div className="auth-field">
                        <label htmlFor="username" className="auth-label">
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
                          className="auth-input"
                        />
                        <p className="auth-hint">
                          3–20 characters. Letters, numbers, and underscores
                          only.
                        </p>
                      </div>

                      <div className="auth-field">
                        <label htmlFor="email" className="auth-label">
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
                          className="auth-input"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="auth-field">
                      <label htmlFor="identifier" className="auth-label">
                        Username or email
                      </label>
                      <input
                        id="identifier"
                        name="identifier"
                        type="text"
                        autoComplete="username"
                        required
                        value={identifier}
                        onChange={(event) =>
                          setIdentifier(event.target.value)
                        }
                        placeholder="Enter your username or email"
                        className="auth-input"
                      />
                    </div>
                  )}

                  <div className="auth-field">
                    <label htmlFor="password" className="auth-label">
                      Password
                    </label>
                    <div className="auth-input-wrap">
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
                        className="auth-input auth-input-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="auth-toggle-password"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden />
                        )}
                      </button>
                    </div>
                  </div>

                  {isRegister && (
                    <div className="auth-field">
                      <label
                        htmlFor="confirmPassword"
                        className="auth-label"
                      >
                        Confirm password
                      </label>
                      <div className="auth-input-wrap">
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
                          className="auth-input auth-input-password"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword((value) => !value)
                          }
                          aria-label={
                            showConfirmPassword
                              ? "Hide confirm password"
                              : "Show confirm password"
                          }
                          className="auth-toggle-password"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="lp-btn-primary lp-btn-lg auth-submit"
                  >
                    {submitting ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
                    ) : isRegister ? (
                      <UserPlus className="h-4 w-4" aria-hidden />
                    ) : (
                      <LogIn className="h-4 w-4" aria-hidden />
                    )}
                    {submitting
                      ? "Please wait..."
                      : isRegister
                        ? "Create account"
                        : "Sign in"}
                  </button>
                </form>

                <div className="auth-switch">
                  {isRegister ? (
                    <>
                      Already have an account?{" "}
                      <Link to="/login" state={location.state}>
                        Sign in
                      </Link>
                    </>
                  ) : (
                    <>
                      Don&apos;t have an account?{" "}
                      <Link to="/register" state={location.state}>
                        Create one
                      </Link>
                    </>
                  )}
                </div>
              </section>
            </div>
        </div>

        <div className="lp-pixel-edge" aria-hidden />
      </main>

      <LandingFooter />
    </div>
  );
}