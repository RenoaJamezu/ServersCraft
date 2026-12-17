import type { CSSProperties } from "react";
import { Blocks, Compass, Map, Mountain, Trees } from "lucide-react";

const ORBIT_ICONS = [
  {
    Icon: Compass,
    className: "discover-orbit discover-orbit--0 discover-orbit-icon",
    style: { "--ox": "72%", "--oy": "22%", "--r": "28px", "--d": "0s", "--t": "14s" },
  },
  {
    Icon: Map,
    className: "discover-orbit discover-orbit--1 discover-orbit-icon",
    style: { "--ox": "38%", "--oy": "55%", "--r": "22px", "--d": "2s", "--t": "11s" },
  },
  {
    Icon: Trees,
    className: "discover-orbit discover-orbit--2 discover-orbit-icon",
    style: { "--ox": "88%", "--oy": "58%", "--r": "18px", "--d": "1s", "--t": "16s" },
  },
  {
    Icon: Mountain,
    className: "discover-orbit discover-orbit--3 discover-orbit-icon",
    style: { "--ox": "18%", "--oy": "78%", "--r": "20px", "--d": "3.5s", "--t": "13s" },
  },
  {
    Icon: Blocks,
    className: "discover-orbit discover-orbit--4 discover-orbit-icon",
    style: { "--ox": "55%", "--oy": "12%", "--r": "24px", "--d": "0.8s", "--t": "12s" },
  },
] as const;

const DRIFT_BLOCKS = [
  { className: "discover-block discover-block--grass", style: { "--x": "5%", "--y": "35%", "--d": "0s", "--t": "9s" } },
  { className: "discover-block discover-block--dirt", style: { "--x": "25%", "--y": "70%", "--d": "1.5s", "--t": "11s" } },
  { className: "discover-block discover-block--stone", style: { "--x": "60%", "--y": "80%", "--d": "0.5s", "--t": "10s" } },
  { className: "discover-block discover-block--grass discover-block--sm", style: { "--x": "80%", "--y": "40%", "--d": "2.2s", "--t": "8s" } },
  { className: "discover-block discover-block--dirt discover-block--sm", style: { "--x": "42%", "--y": "28%", "--d": "3s", "--t": "12s" } },
] as const;

export default function DiscoverDecor() {
  return (
    <div className="discover-decor" aria-hidden="true">
      {DRIFT_BLOCKS.map(({ className, style }, index) => (
        <span
          key={`block-${index}`}
          className={className}
          style={style as CSSProperties}
        />
      ))}

      {ORBIT_ICONS.map(({ Icon, className, style }, index) => (
        <span
          key={`orbit-${index}`}
          className={className}
          style={style as CSSProperties}
        >
          <Icon size={20} strokeWidth={1.65} />
        </span>
      ))}
    </div>
  );
}
