import {
  ChestIcon,
  CompassIcon,
  GrassBlockIcon,
  HeartIcon,
  ShieldIcon,
} from "../PixelIcons";

const pillars = [
  {
    icon: GrassBlockIcon,
    title: "Build",
    description:
      "Stack blocks into homes, farms, and wild megabases. Minecraft is creativity with no blueprint required.",
  },
  {
    icon: CompassIcon,
    title: "Explore",
    description:
      "Wander biomes, find villages, and chase the next adventure. Every seed is a new story waiting to happen.",
  },
  {
    icon: ShieldIcon,
    title: "Survive",
    description:
      "Gear up, light the caves, and defend your base. Nights are spooky — that is half the fun.",
  },
  {
    icon: HeartIcon,
    title: "Play together",
    description:
      "Multiplayer servers turn solo crafting into shared memories. That is why communities matter.",
  },
];

export default function AboutMinecraft() {
  return (
    <section
      id="about"
      className="lp-section lp-section-about"
      aria-labelledby="lp-about-title"
    >
      <div className="lp-section-inner">
        <header className="lp-section-header">
          <h2 id="lp-about-title" className="lp-pixel-title">
            What is Minecraft?
          </h2>
          <p>
            Minecraft is a sandbox game where you mine resources, craft tools,
            and shape the world block by block. On multiplayer servers, players
            team up in survival, creative, roleplay, and minigame worlds —
            guilds, shops, events, and inside jokes included.
          </p>
        </header>

        <div className="lp-card-grid lp-card-grid-4">
          {pillars.map((item) => (
            <article key={item.title} className="lp-card lp-inventory-slot">
              <div className="lp-card-icon">
                <item.icon size={40} />
              </div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>

        <div
          className="lp-card"
          style={{
            marginTop: "1.5rem",
            display: "flex",
            gap: "1rem",
            alignItems: "flex-start",
            flexWrap: "wrap",
          }}
        >
          <div className="lp-card-icon">
            <ChestIcon size={40} />
          </div>
          <div style={{ flex: "1 1 16rem" }}>
            <h3 className="lp-pixel-title" style={{ fontSize: "1rem" }}>
              Why join a server?
            </h3>
            <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
              Servers add rules, economies, ranks, and friends who log in at the
              same time as you. ServersCraft is the friendly control panel that
              keeps those communities organized — so you spend more time
              playing and less time chasing spreadsheets.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}