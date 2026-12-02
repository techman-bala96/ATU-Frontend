export default function GoldDivider({ label }: { label?: string }) {
  if (label) {
    return (
      <div className="gold-rule my-5">
        <span>{label}</span>
      </div>
    );
  }
  return (
    <div className="my-5 flex items-center gap-3">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[rgba(201,162,78,0.55)] to-transparent" />
      <span className="diamond" />
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[rgba(201,162,78,0.55)] to-transparent" />
    </div>
  );
}
