"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import BrandLockup from "@/components/brand/BrandLockup";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/look", label: "Look" },
  { href: "/gambits", label: "Gambits" },
  { href: "/templates/new", label: "Upload" },
] as const;

export default function StudioNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line-soft)] bg-[#0b0b0b]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <BrandLockup />
        <nav className="hidden items-center gap-5 md:flex">
          {LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative text-[11px] font-medium uppercase tracking-[0.18em] transition ${
                  active ? "text-[var(--gold-bright)]" : "text-[#cbbda4] hover:text-[var(--gold-bright)]"
                }`}
              >
                {link.label}
                {active ? (
                  <span className="absolute -bottom-2 left-1/2 h-px w-8 -translate-x-1/2 bg-[var(--gold)]" />
                ) : null}
              </Link>
            );
          })}
        </nav>
        <Link href="/gambits" className="btn-ghost-gold !px-3 !py-1.5 text-[11px] uppercase tracking-[0.14em]">
          Get started
        </Link>
      </div>
      <nav className="flex gap-3 overflow-x-auto border-t border-[var(--line-soft)] px-4 py-2 md:hidden">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="whitespace-nowrap text-[10px] uppercase tracking-[0.16em] text-[#cbbda4]"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
