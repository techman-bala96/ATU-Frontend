import Link from "next/link";

import BrandMark from "@/components/brand/BrandMark";
import { PRODUCT_BRAND } from "@/lib/templateMeta";

type Props = {
  href?: string;
  compact?: boolean;
  className?: string;
};

export default function BrandLockup({ href = "/", compact = false, className = "" }: Props) {
  const inner = (
    <span className={`inline-flex min-w-0 items-center gap-2.5 sm:gap-3 ${className}`}>
      <BrandMark className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" priority />
      <span className="min-w-0">
        <span
          className={`font-display block leading-[1.05] tracking-tight text-[var(--gold-bright)] ${
            compact ? "text-base sm:text-lg" : "text-[0.95rem] sm:text-lg md:text-xl"
          }`}
        >
          {PRODUCT_BRAND}
        </span>
      </span>
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="group transition hover:opacity-95" aria-label={PRODUCT_BRAND}>
      {inner}
    </Link>
  );
}
