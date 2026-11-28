/** Loading placeholder matching CatalogCard's shape — shown in Browse
 * Catalog's grid while the product list fetch is in flight. */
export function CatalogCardSkeleton() {
  return (
    <div className="flex h-full min-w-0 animate-pulse flex-col rounded-[14px] border border-border bg-surface p-[11px]">
      <div className="mb-[9px] h-[86px] w-full rounded-[10px] bg-surface-2" />
      <div className="h-[12px] w-full rounded bg-surface-2" />
      <div className="mt-[6px] h-[10px] w-1/2 rounded bg-surface-2" />
      <div className="mt-[8px] h-[14px] w-1/3 rounded bg-surface-2" />
      <div className="mt-auto h-[28px] w-full rounded-full bg-surface-2" />
    </div>
  );
}
