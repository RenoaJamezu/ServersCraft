import {
  Bell,
  CircleDollarSign,
  Compass,
  FileText,
  Gift,
  Search,
  Server,
  Users,
  Wallet,
} from "lucide-react";

const playerFeatures = [
  { icon: Search, text: "Discover public Minecraft servers and browse listings" },
  { icon: Compass, text: "Apply to join with server-specific application flows" },
  { icon: Wallet, text: "Memberships, fees, and payment history in one place" },
  { icon: Gift, text: "Available offers and track your purchases" },
  { icon: Bell, text: "Notifications when something needs your attention" },
];

const ownerFeatures = [
  { icon: Users, text: "Manage players and membership administration" },
  { icon: FileText, text: "Review join requests and grow your whitelist" },
  { icon: CircleDollarSign, text: "Payments, transactions, expenses, and reports" },
  { icon: Server, text: "Server workspace with settings and payment methods" },
  { icon: Users, text: "Staff roles and permissions for your team" },
];

export default function Features() {
  return (
    <section
      id="features"
      className="lp-section"
      aria-labelledby="lp-features-title"
    >
      <div className="lp-section-inner">
        <header className="lp-section-header">
          <h2 id="lp-features-title" className="lp-pixel-title">
            What you can do on ServersCraft
          </h2>
          <p>
            Whether you are hopping between SMPs or running your own realm,
            these tools match how Minecraft communities actually work.
          </p>
        </header>

        <div className="lp-features-split">
          <article className="lp-card">
            <h3>For players</h3>
            <ul className="lp-feature-list">
              {playerFeatures.map((item) => (
                <li key={item.text}>
                  <item.icon size={18} aria-hidden />
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="lp-card">
            <h3>For owners &amp; staff</h3>
            <ul className="lp-feature-list">
              {ownerFeatures.map((item) => (
                <li key={item.text}>
                  <item.icon size={18} aria-hidden />
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}