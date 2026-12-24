
import { useState, type FormEvent } from "react";
import {
  Blocks,
  House,
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { ThemeToggle } from "../../components/ui";
import { supabase } from "../../utils/supabase";
import "../landing/landing.css";
import "./auth.css";
import LandingFooter from "../landing/components/LandingFooter";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { user, loading, isPasswordRecovery, clearPasswordRecovery } =
    useAuth();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess(false);

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) throw updateError;

      clearPasswordRecovery();
      setSuccess(true);
      setPassword("");
      setConfirmPassword("");

      window.setTimeout(() => {
        navigate("/dashboard", { replace: true });
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your password. Please request a new recovery link.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-400">
        Verifying recovery link...
      </div>
    );
  }

  if (!user || !isPasswordRecovery) {
    return <Navigate to="/forgot-password" replace />;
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
                <h1
                  id="auth-form-title"
                  className="lp-pixel-title auth-card-title"
                >
                  Set a new password
                </h1>
                <p className="auth-card-subtitle">
                  Choose a new password for your ServersCraft account.
                </p>
              </header>

              {error && (
                <div role="alert" className="auth-alert auth-alert-error">
                  <CircleAlert className="h-4 w-4" aria-hidden />
                  <p>{error}</p>
                </div>
              )}

              {success && (
                <div role="status" className="auth-alert auth-alert-success">
                  <CircleCheck className="h-4 w-4" aria-hidden />
                  <p>
                    Your password has been updated. Redirecting you to your
                    dashboard...
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="auth-form">
                <div className="auth-field">
                  <label htmlFor="password" className="auth-label">
                    New password
                  </label>
                  <div className="auth-input-wrap">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter your new password"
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
                  <p className="auth-hint">At least 8 characters.</p>
                </div>

                <div className="auth-field">
                  <label htmlFor="confirmPassword" className="auth-label">
                    Confirm new password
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
                      placeholder="Re-enter your new password"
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

                <button
                  type="submit"
                  disabled={submitting || success}
                  className="lp-btn-primary lp-btn-lg auth-submit"
                >
                  {submitting ? (
                    <LoaderCircle
                      className="h-4 w-4 animate-spin"
                      aria-hidden
                    />
                  ) : (
                    <LockKeyhole className="h-4 w-4" aria-hidden />
                  )}
                  {submitting ? "Updating..." : "Update password"}
                </button>
              </form>

              <div className="auth-switch">
                <Link to="/login">Back to sign in</Link>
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
