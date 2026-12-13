import { EmeraldIcon, GrassBlockIcon, PickaxeIcon } from "../PixelIcons";

const steps = [
  {
    num: "1",
    icon: GrassBlockIcon,
    title: "Create your account",
    description:
      "Sign up with a username and email. It only takes a minute — no mod install required.",
  },
  {
    num: "2",
    icon: EmeraldIcon,
    title: "Find or create a server",
    description:
      "Discover communities to join, or spin up a workspace for a server you already run.",
  },
  {
    num: "3",
    icon: PickaxeIcon,
    title: "Play and manage",
    description:
      "Jump in-game with your friends while memberships, requests, and payments stay tidy here.",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="lp-section lp-section-about"
      aria-labelledby="lp-steps-title"
    >
      <div className="lp-section-inner">
        <header className="lp-section-header">
          <h2 id="lp-steps-title" className="lp-pixel-title">
            How it works
          </h2>
          <p>Three simple steps from visitor to village regular.</p>
        </header>

        <div className="lp-steps">
          {steps.map((step) => (
            <article key={step.num} className="lp-card lp-step">
              <span className="lp-step-num">{step.num}</span>
              <div className="lp-card-icon">
                <step.icon size={36} />
              </div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}