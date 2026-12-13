type PixelIconProps = {
  size?: number;
  className?: string;
};

const crisp = { shapeRendering: "crispEdges" as const };

export function GrassBlockIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="0" y="0" width="16" height="4" fill="#5cb85c" />
      <rect x="0" y="4" width="16" height="2" fill="#4aa84a" />
      <rect x="0" y="6" width="16" height="10" fill="#8b6914" />
      <rect x="2" y="8" width="3" height="3" fill="#6b4f10" />
      <rect x="10" y="10" width="4" height="2" fill="#6b4f10" />
    </svg>
  );
}

export function DiamondIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="7" y="1" width="2" height="2" fill="#7dd3fc" />
      <rect x="5" y="3" width="6" height="2" fill="#38bdf8" />
      <rect x="3" y="5" width="10" height="2" fill="#0ea5e9" />
      <rect x="2" y="7" width="12" height="3" fill="#0284c7" />
      <rect x="3" y="10" width="10" height="2" fill="#0369a1" />
      <rect x="5" y="12" width="6" height="2" fill="#0c4a6e" />
    </svg>
  );
}

export function EmeraldIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="6" y="2" width="4" height="2" fill="#6ee7b7" />
      <rect x="4" y="4" width="8" height="2" fill="#34d399" />
      <rect x="3" y="6" width="10" height="3" fill="#10b981" />
      <rect x="4" y="9" width="8" height="2" fill="#059669" />
      <rect x="5" y="11" width="6" height="2" fill="#047857" />
      <rect x="7" y="13" width="2" height="1" fill="#065f46" />
    </svg>
  );
}

export function TntIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="2" y="2" width="12" height="12" fill="#ef4444" />
      <rect x="2" y="2" width="12" height="3" fill="#fca5a5" />
      <rect x="2" y="11" width="12" height="3" fill="#b91c1c" />
      <rect x="4" y="6" width="8" height="4" fill="#fef3c7" />
      <rect x="5" y="7" width="2" height="2" fill="#1a1f24" />
      <rect x="9" y="7" width="2" height="2" fill="#1a1f24" />
      <rect x="6" y="9" width="4" height="1" fill="#1a1f24" />
    </svg>
  );
}

export function HeartIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="3" y="4" width="2" height="2" fill="#f87171" />
      <rect x="11" y="4" width="2" height="2" fill="#f87171" />
      <rect x="2" y="6" width="12" height="2" fill="#ef4444" />
      <rect x="2" y="8" width="12" height="2" fill="#dc2626" />
      <rect x="3" y="10" width="10" height="2" fill="#b91c1c" />
      <rect x="4" y="12" width="8" height="2" fill="#991b1b" />
      <rect x="6" y="14" width="4" height="1" fill="#7f1d1d" />
    </svg>
  );
}

export function PickaxeIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="2" y="12" width="3" height="2" fill="#78716c" />
      <rect x="4" y="10" width="2" height="2" fill="#a8a29e" />
      <rect x="5" y="8" width="2" height="2" fill="#d6d3d1" />
      <rect x="6" y="6" width="2" height="2" fill="#e7e5e4" />
      <rect x="7" y="2" width="4" height="2" fill="#94a3b8" />
      <rect x="9" y="4" width="4" height="2" fill="#64748b" />
      <rect x="11" y="6" width="3" height="2" fill="#475569" />
    </svg>
  );
}

export function ChestIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="2" y="4" width="12" height="10" fill="#92400e" />
      <rect x="2" y="4" width="12" height="3" fill="#b45309" />
      <rect x="6" y="7" width="4" height="3" fill="#fcd34d" />
      <rect x="7" y="8" width="2" height="1" fill="#78350f" />
    </svg>
  );
}

export function CompassIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="5" y="2" width="6" height="2" fill="#fbbf24" />
      <rect x="3" y="4" width="10" height="2" fill="#f59e0b" />
      <rect x="2" y="6" width="12" height="4" fill="#d97706" />
      <rect x="3" y="10" width="10" height="2" fill="#f59e0b" />
      <rect x="7" y="7" width="2" height="2" fill="#fef3c7" />
    </svg>
  );
}

export function ShieldIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="4" y="2" width="8" height="2" fill="#94a3b8" />
      <rect x="3" y="4" width="10" height="2" fill="#64748b" />
      <rect x="3" y="6" width="10" height="6" fill="#475569" />
      <rect x="4" y="12" width="8" height="2" fill="#334155" />
      <rect x="6" y="14" width="4" height="1" fill="#1e293b" />
      <rect x="7" y="7" width="2" height="3" fill="#34d399" />
    </svg>
  );
}

export function PlayersIcon({ size = 32, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      {...crisp}
    >
      <rect x="5" y="2" width="6" height="3" fill="#fcd34d" />
      <rect x="4" y="5" width="8" height="4" fill="#38bdf8" />
      <rect x="2" y="9" width="5" height="5" fill="#34d399" />
      <rect x="9" y="9" width="5" height="5" fill="#a78bfa" />
    </svg>
  );
}