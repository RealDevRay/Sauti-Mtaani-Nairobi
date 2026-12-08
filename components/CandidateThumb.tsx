"use client";
import { useState } from "react";
import Image from "next/image";
import { candidateInitials } from "@/lib/candidate-images";

export type CandidateThumbShape = "circle" | "portrait";

const SIZE_PRESETS = {
  ballot: { width: 40, height: 40, shape: "circle" as const },
  ranking: { width: 56, height: 72, shape: "portrait" as const },
} as const;

/**
 * Candidate thumbnail with a fallback chain: each registered filename is tried
 * in turn; initials render when all sources fail.
 */
export function CandidateThumb({
  label,
  sources,
  size = "ballot",
  shape,
  width,
  height,
  className = "",
}: {
  label: string;
  sources: string[];
  size?: keyof typeof SIZE_PRESETS | "custom";
  shape?: CandidateThumbShape;
  width?: number;
  height?: number;
  className?: string;
}) {
  const preset = size !== "custom" ? SIZE_PRESETS[size] : null;
  const w = width ?? preset?.width ?? 40;
  const h = height ?? preset?.height ?? 40;
  const resolvedShape = shape ?? preset?.shape ?? "circle";
  const [index, setIndex] = useState(0);
  const src = sources[index];

  const rounding = resolvedShape === "circle" ? "rounded-full" : "rounded-md";

  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={w}
        height={h}
        loading="lazy"
        onError={() => setIndex((i) => i + 1)}
        className={`shrink-0 bg-surface-muted object-cover ring-1 ring-border-subtle dark:bg-white/10 dark:ring-white/10 ${rounding} ${className}`}
        style={resolvedShape === "portrait" ? { width: w, height: h } : { width: w, height: h }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center bg-surface-muted text-xs font-bold text-text-secondary dark:bg-white/10 dark:text-warm-sand ${resolvedShape === "circle" ? "rounded-full" : "rounded-md"} ${className}`}
      style={{ width: w, height: h }}
    >
      {candidateInitials(label)}
    </span>
  );
}

export function RepresentativePortrait({
  label,
  sources,
  className = "",
}: {
  label: string;
  sources: string[];
  className?: string;
}) {
  return <CandidateThumb label={label} sources={sources} size="ranking" className={className} />;
}