import { Navigation } from '@/components/Navigation';

const shimmer = 'animate-pulse bg-muted/60';

export function ProgressSkeleton() {
  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="bg-gradient-to-b from-primary/20 to-background pt-8 pb-6 px-4">
        <div className="max-w-lg mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div className={`${shimmer} h-7 w-32 rounded-full`} />
            <div className={`${shimmer} h-9 w-20 rounded-full`} />
          </div>
          <div className="flex flex-col items-center gap-4">
            <div className={`${shimmer} h-28 w-28 rounded-full`} />
            <div className={`${shimmer} h-3 w-40 rounded-full`} />
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-30 bg-background border-b border-border">
        <div className="max-w-lg mx-auto px-4 flex">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={`tab-${index}`} className={`${shimmer} flex-1 h-12 m-2 rounded-full`} />
          ))}
        </div>
      </div>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        <div className="bg-card rounded-2xl p-6 shadow-card space-y-4">
          <div className={`${shimmer} h-5 w-28 rounded-full`} />
          <div className={`${shimmer} h-10 w-full rounded-full`} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={`stat-${index}`} className="bg-card rounded-2xl p-4 shadow-card space-y-3">
              <div className={`${shimmer} h-6 w-1/2 rounded-full`} />
              <div className={`${shimmer} h-4 w-2/3 rounded-full`} />
            </div>
          ))}
        </div>

        {Array.from({ length: 3 }).map((_, index) => (
          <div key={`row-${index}`} className="bg-card rounded-2xl p-5 shadow-card space-y-3">
            <div className={`${shimmer} h-4 w-1/3 rounded-full`} />
            <div className={`${shimmer} h-3 w-full rounded-full`} />
          </div>
        ))}
      </main>

      <Navigation />
    </div>
  );
}
