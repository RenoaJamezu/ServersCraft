import { Blocks } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "../../../components/ui";

export default function LandingNav() {
  return (
    <header className="lp-nav">
      <div className="lp-nav-inner">
        <Link to="/" className="lp-logo">
          <span className="lp-logo-icon">
            <Blocks size={22} strokeWidth={2.25} />
          </span>
          ServersCraft
        </Link>

        <nav className="lp-nav-links" aria-label="Page sections">
          <a href="#about" className="lp-nav-link">
            About
          </a>
          <a href="#features" className="lp-nav-link">
            Features
          </a>
          <a href="#how-it-works" className="lp-nav-link">
            How it works
          </a>
        </nav>

        <div className="lp-nav-actions">
          <ThemeToggle />
          <Link to="/login" className="lp-btn-secondary">
            Sign in
          </Link>
        </div>
      </div>
    </header>
  );
}