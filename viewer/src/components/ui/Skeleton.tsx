interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div className={`animate-pulse bg-[#222228] rounded ${className}`} />
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative w-full h-[60vh] md:h-[75vh] bg-[#0B0B0D]">
      <Skeleton className="absolute inset-0 w-full h-full rounded-none" />
      <div className="absolute inset-0 cinematic-gradient-left" />
      <div className="absolute inset-0 cinematic-gradient-bottom" />
      
      <div className="absolute bottom-[10%] left-[4%] md:left-14 w-full md:w-1/2 space-y-4">
        <Skeleton className="h-12 md:h-16 w-3/4" />
        <Skeleton className="h-6 w-1/4" />
        <Skeleton className="h-20 w-full" />
        <div className="flex gap-3 pt-4">
          <Skeleton className="h-12 w-32 rounded-md" />
          <Skeleton className="h-12 w-32 rounded-md" />
        </div>
      </div>
    </div>
  );
}

export function ContentRowSkeleton() {
  return (
    <div className="px-[4%] md:px-14 pb-12">
      <Skeleton className="h-8 w-48 mb-4" />
      <div className="flex gap-2 overflow-hidden">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="flex-none w-[120px] sm:w-[150px] md:w-[180px] lg:w-[220px] aspect-[2/3] rounded-md" />
        ))}
      </div>
    </div>
  );
}
