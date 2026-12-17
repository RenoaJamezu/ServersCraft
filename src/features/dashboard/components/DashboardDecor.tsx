import type { CSSProperties } from "react";
import { Gem, Pickaxe, Sparkles, Sprout, Sword } from "lucide-react";

const FLOATING_ICONS = [
  {
    className: "dash-float dash-float--0 dash-float-icon--emerald",
    Icon: Pickaxe,
    size: 26,
    style: { "--x": "8%", "--y": "18%", "--d": "0s", "--t": "4.2s" } as const,
  },
  {
    className: "dash-float dash-float--1 dash-float-icon--sky",
    Icon: Sword,
    size: 22,
    style: { "--x": "52%", "--y": "8%", "--d": "0.6s", "--t": "3.8s" } as const,
  },
  {
    className: "dash-float dash-float--2 dash-float-icon--amber",
    Icon: Gem,
    size: 24,
    style: { "--x": "78%", "--y": "32%", "--d": "1.1s", "--t": "4.6s" } as const,
  },
  {
    className: "dash-float dash-float--3 dash-float-icon--violet",
    Icon: Sprout,
    size: 23,
    style: { "--x": "28%", "--y": "55%", "--d": "0.3s", "--t": "5s" } as const,
  },
  {
    className: "dash-float dash-float--4 dash-float-icon--accent",
    Icon: Sparkles,
    size: 20,
    style: { "--x": "62%", "--y": "62%", "--d": "1.5s", "--t": "3.4s" } as const,
  },
] as const;

const PIXEL_PARTICLES = [
  { className: "dash-pixel dash-pixel--rise", style: { "--x": "12%", "--y": "70%", "--d": "0s", "--t": "5.5s" } },
  { className: "dash-pixel dash-pixel--rise", style: { "--x": "35%", "--y": "82%", "--d": "1.2s", "--t": "6s" } },
  { className: "dash-pixel dash-pixel--rise", style: { "--x": "58%", "--y": "75%", "--d": "2.4s", "--t": "5.2s" } },
  { className: "dash-pixel dash-pixel--rise", style: { "--x": "85%", "--y": "88%", "--d": "0.8s", "--t": "6.8s" } },
  { className: "dash-pixel dash-pixel--rise dash-pixel--sm", style: { "--x": "72%", "--y": "45%", "--d": "3s", "--t": "4.8s" } },
  { className: "dash-pixel dash-pixel--twinkle", style: { "--x": "18%", "--y": "40%", "--d": "0.4s", "--t": "2.2s" } },
  { className: "dash-pixel dash-pixel--twinkle", style: { "--x": "48%", "--y": "28%", "--d": "1s", "--t": "2.8s" } },
  { className: "dash-pixel dash-pixel--twinkle dash-pixel--sm", style: { "--x": "90%", "--y": "52%", "--d": "1.8s", "--t": "2.4s" } },
] as const;

export default function DashboardDecor() {
  return (
    <div className="dash-decor" aria-hidden="true">
      {FLOATING_ICONS.map(({ className, Icon, size, style }, index) => (
        <span
          key={index}
          className={className}
          style={style as CSSProperties}
        >
          <Icon size={size} strokeWidth={1.75} />
        </span>
      ))}

      {PIXEL_PARTICLES.map(({ className, style }, index) => (
        <span
          key={index}
          className={className}
          style={style as CSSProperties}
        />
      ))}
    </div>
  );
}