/** Loading placeholder matching ProductCard's shape — shown in "Matched to
 * Your Scan" while the routine fetch is in flight. */
export function ProductCardSkeleton() {
  return (
    <div className="flex h-full w-[132px] shrink-0 animate-pulse flex-col rounded-[14px] border border-border bg-surface p-[11px]">
      <div className="mb-[9px] h-[72px] w-full rounded-[10px] bg-surface-2" />
      <div className="h-[12px] w-full rounded bg-surface-2" />
      <div className="mt-[6px] h-[10px] w-2/3 rounded bg-surface-2" />
      <div className="mt-auto h-[28px] w-full rounded-full bg-surface-2" />
    </div>
  );
}
