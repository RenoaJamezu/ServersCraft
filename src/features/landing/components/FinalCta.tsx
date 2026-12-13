import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function FinalCta() {
  return (
    <section className="lp-cta-band" aria-labelledby="lp-cta-title">
      <h2 id="lp-cta-title" className="lp-pixel-title">
        Ready to craft your community?
      </h2>
      <p>
        Join ServersCraft and turn your server list into a real home base.
      </p>
      <Link to="/login" className="lp-btn-primary lp-btn-lg">
        Get Started
        <ArrowRight size={18} aria-hidden />
      </Link>
    </section>
  );
}