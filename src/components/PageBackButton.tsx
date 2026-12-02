"use client";

import { useRouter } from "next/navigation";

type Props = {
  fallbackHref?: string;
  label?: string;
};

export default function PageBackButton({ fallbackHref = "/", label = "Back" }: Props) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) {
          router.back();
        } else {
          router.push(fallbackHref);
        }
      }}
      className="rounded-md border border-[var(--line)] px-3 py-2 text-sm text-[#d9d0c2] transition hover:border-[var(--gold)] hover:text-[#f7efe2]"
    >
      {label}
    </button>
  );
}
