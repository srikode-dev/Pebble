/** Soft pulsing skeleton blocks shown while page data loads */
export function SkeletonBlock({ className = "h-24 w-full" }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-[28px] bg-stone/70 ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-3.5" aria-busy="true" aria-label="Loading">
      <SkeletonBlock className="h-10 w-44 rounded-full" />
      <SkeletonBlock className="h-44" />
      <div className="grid grid-cols-3 gap-2.5">
        <SkeletonBlock className="h-24 rounded-3xl" />
        <SkeletonBlock className="h-24 rounded-3xl" />
        <SkeletonBlock className="h-24 rounded-3xl" />
      </div>
      <SkeletonBlock className="h-48" />
    </div>
  );
}
