import "./landing.css";
import LandingNav from "./components/LandingNav";
import Hero from "./components/Hero";
import AboutMinecraft from "./components/AboutMinecraft";
import Features from "./components/Features";
import HowItWorks from "./components/HowItWorks";
import FinalCta from "./components/FinalCta";
import LandingFooter from "./components/LandingFooter";

export default function LandingPage() {
  return (
    <div className="lp-root">
      <LandingNav />
      <main>
        <Hero />
        <AboutMinecraft />
        <Features />
        <HowItWorks />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}