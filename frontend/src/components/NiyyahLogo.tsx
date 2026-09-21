import { cn } from "@/lib/utils";

interface NiyyahLogoProps {
  size?: "xs" | "sm" | "md" | "lg";
  /** Render only the crescent SVG, no background wrapper — for use on colored panels */
  naked?: boolean;
  className?: string;
}

const SIZES = {
  xs: { box: 24, rx: 7,  icon: 13 },
  sm: { box: 28, rx: 8,  icon: 15 },
  md: { box: 36, rx: 10, icon: 20 },
  lg: { box: 52, rx: 14, icon: 29 },
};

function CrescentSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {/* Crescent: white outer circle + offset inner circle that "bites" into it */}
      <circle cx="9"  cy="10.5" r="7"   fill="rgba(255,255,255,0.94)" />
      <circle cx="13" cy="8"    r="5.6" fill="#4B6B22" />
      {/* Star */}
      <circle cx="17" cy="4"    r="1.5" fill="rgba(255,255,255,0.94)" />
    </svg>
  );
}

export function NiyyahLogo({ size = "md", naked = false, className }: NiyyahLogoProps) {
  const { box, rx, icon } = SIZES[size];

  if (naked) {
    return <CrescentSvg size={icon} />;
  }

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center bg-brand-gradient shadow-primary-glow",
        className
      )}
      style={{ width: box, height: box, borderRadius: rx }}
      role="img"
      aria-label="Niyyah"
    >
      <CrescentSvg size={icon} />
    </div>
  );
}
