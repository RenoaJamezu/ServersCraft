
import { useState, type FormEvent } from "react";
import {
  Blocks,
  House,
  CircleAlert,
  CircleCheck,
  LoaderCircle,
  Mail,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "../../components/ui";
import { supabase } from "../../utils/supabase";
import "../landing/landing.css";
import "./auth.css";
import LandingFooter from "../landing/components/LandingFooter";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess(false);
    setSubmitting(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();

      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });

      if (resetError) throw resetError;

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send the recovery email. Please try again.",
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
                <h1
                  id="auth-form-title"
                  className="lp-pixel-title auth-card-title"
                >
                  Forgot password?
                </h1>
                <p className="auth-card-subtitle">
                  Enter the email address associated with your account. We’ll
                  send you a link to reset your password.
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
                    If an account exists for that email, a password recovery
                    link has been sent. Check your inbox and spam folder.
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="auth-form">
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
                  <p className="auth-hint">
                    Password recovery requires your registered email address,
                    not your ServersCraft username.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="lp-btn-primary lp-btn-lg auth-submit"
                >
                  {submitting ? (
                    <LoaderCircle
                      className="h-4 w-4 animate-spin"
                      aria-hidden
                    />
                  ) : (
                    <Mail className="h-4 w-4" aria-hidden />
                  )}
                  {submitting ? "Sending..." : "Send recovery link"}
                </button>
              </form>

              <div className="auth-switch">
                Remember your password? <Link to="/login">Sign in</Link>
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
