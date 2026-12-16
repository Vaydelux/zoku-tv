import { useId } from "react";
import { ZOKU_MARK, ZOKU_WORDMARK, ZOKU_GRADIENTS } from "@/lib/zoku-logo";

type BrandMarkSize = "xs" | "sm" | "md" | "lg";
const SIZE_MAP: Record<BrandMarkSize, string> = {
  xs: "h-5", sm: "h-6", md: "h-7 sm:h-8", lg: "h-12 sm:h-14",
};

interface BrandMarkProps {
  size?: BrandMarkSize;
  className?: string;
  pulse?: boolean;
}

/** Horizontal lockup for navigation; full supplied vector geometry, no font dependency. */
export function BrandMark({ size = "md", className = "", pulse = false }: BrandMarkProps) {
  const id = useId();
  const gradient = (name: string) => `url(#${id}-${name})`;
  return (
    <svg viewBox="0 0 440 100" role="img" aria-label="Zoku TV"
      className={`zoku-canonical-brand block w-auto shrink-0 select-none ${SIZE_MAP[size]} ${className}`.trim()}>
      <defs>
        {ZOKU_GRADIENTS.map(({ id: name, mid, ...coords }) => (
          <linearGradient key={name} id={`${id}-${name}`} {...coords}>
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset={mid} stopColor="var(--primary)" />
            <stop offset="100%" stopColor="var(--accent)" />
          </linearGradient>
        ))}
      </defs>
      <g transform="translate(-42 -51) scale(.63)" className={pulse ? "animate-pulse motion-reduce:animate-none" : undefined}>
        {ZOKU_MARK.map(([d, kind], index) => (
          <path key={index} d={d} fillRule="evenodd"
            fill={kind === "shadow" ? "#000" : kind === "highlight" ? "var(--on-surface)" : gradient(kind)}
            opacity={kind === "shadow" ? .22 : 1} />
        ))}
      </g>
      <g transform="translate(95 -251)">
        {ZOKU_WORDMARK.map(([d, kind], index) => (
          <path key={index} d={d} fillRule="evenodd" fill={kind === "primary" ? "var(--on-surface)" : "var(--primary)"} />
        ))}
      </g>
    </svg>
  );
}
