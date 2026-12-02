"use client";

import Image from "next/image";

import {
  BRAND_MARK_SRC as BROWSE_BRAND_MARK_SRC,
  BRAND_NAME,
  BrandMarkIcon,
  BrandLockup as StudioBrandLockup,
} from "@/components/browse/BrandMark";

export { BROWSE_BRAND_MARK_SRC, BRAND_NAME, BrandMarkIcon, StudioBrandLockup };

/** Approved mandala-fold brand mark. Never AG letterforms. */
export const BRAND_MARK_SRC = "/brand/brand-mark.png";

type Props = {
  className?: string;
  priority?: boolean;
};

/** Studio browse mark (PNG). Used by Home / Events / Look / Gambits. */
export default function BrandMark({ className = "h-9 w-9", priority = false }: Props) {
  return (
    <span className={`relative inline-block overflow-hidden ${className}`}>
      <Image
        src={BRAND_MARK_SRC}
        alt=""
        fill
        sizes="64px"
        priority={priority}
        className="object-contain"
      />
    </span>
  );
}

/** Named mark wrapper used by older template chrome. */
export function BrandMarkSized({
  size = 28,
  className = "",
  title = BRAND_NAME,
  rounded = true,
}: {
  size?: number;
  className?: string;
  title?: string;
  rounded?: boolean;
}) {
  return (
    <span
      title={title}
      className={`inline-flex shrink-0 overflow-hidden ${rounded ? "rounded-sm" : ""} ${className}`}
      style={{ width: size, height: size }}
    >
      <BrandMarkIcon size={size} className="h-full w-full" />
    </span>
  );
}

export function BrandLockup({
  compact = false,
  inverted = false,
  className = "",
  markSize,
}: {
  compact?: boolean;
  inverted?: boolean;
  className?: string;
  markSize?: number;
}) {
  const size = markSize ?? (compact ? 28 : 36);
  void inverted;
  return (
    <div className={`flex items-center gap-2.5 text-[#e8e6e3] ${className}`}>
      <BrandMarkSized size={size} className="ring-1 ring-white/15" />
      <div className="min-w-0 leading-tight">
        <p className={`font-semibold tracking-tight ${compact ? "text-sm" : "text-base"}`}>
          {BRAND_NAME}
        </p>
        {!compact && (
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/45">
            Template studio
          </p>
        )}
      </div>
    </div>
  );
}
