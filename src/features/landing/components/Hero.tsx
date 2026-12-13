import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import FloatingBlocks from "./FloatingBlocks";
import { GrassBlockIcon, PlayersIcon } from "../PixelIcons";

export default function Hero() {
  return (
    <section className="lp-hero" aria-labelledby="lp-hero-title">
      <div className="lp-stars" aria-hidden />
      <div className="lp-cloud lp-cloud-1" aria-hidden />
      <div className="lp-cloud lp-cloud-2" aria-hidden />
      <div className="lp-cloud lp-cloud-3" aria-hidden />
      <div className="lp-hero-grid">
        <div>
          <p className="lp-hero-badge">
            <Sparkles size={14} aria-hidden />
            Made for Minecraft players
          </p>
          <h1 id="lp-hero-title" className="lp-pixel-title">
            Your Minecraft community, all in one place
          </h1>
          <p className="lp-hero-lead">
            ServersCraft helps players discover servers, join communities, and
            keep up with memberships — while owners run players, payments, and
            staff from one cozy hub. Build, play, and grow together.
          </p>
          <div className="lp-hero-cta">
            <Link to="/login" className="lp-btn-primary lp-btn-lg">
              Get Started
              <ArrowRight size={18} aria-hidden />
            </Link>
            <p className="lp-hero-note">
              New here?{" "}
              <Link to="/register">Create a free account</Link>
            </p>
          </div>
        </div>

        <div className="lp-hero-visual">
          <FloatingBlocks />
          <div className="lp-island">
            <div className="lp-island-grass" aria-hidden />
            <div className="lp-card-icon" style={{ margin: "0 auto 1rem" }}>
              <GrassBlockIcon size={48} />
            </div>
            <p
              className="lp-pixel-title"
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1.125rem",
                textAlign: "center",
              }}
            >
              Welcome, crafter!
            </p>
            <p
              style={{
                margin: 0,
                fontSize: "0.875rem",
                lineHeight: 1.5,
                textAlign: "center",
                color: "var(--lp-text-muted)",
              }}
            >
              Team up on survival worlds, minigames, and SMPs — manage it all
              without leaving the blocky vibes behind.
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginTop: "1rem",
              }}
            >
              <PlayersIcon size={40} />
            </div>
          </div>
        </div>
      </div>
      <div className="lp-pixel-edge" aria-hidden />
    </section>
  );
}