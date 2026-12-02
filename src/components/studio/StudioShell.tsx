import StudioNav from "@/components/studio/StudioNav";

export default function StudioShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="agi-shell text-[var(--foreground)]">
      <StudioNav />
      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">{children}</main>
    </div>
  );
}
