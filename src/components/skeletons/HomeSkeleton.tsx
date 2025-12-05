import { Navigation } from '@/components/Navigation';

const shimmer = 'animate-pulse bg-muted/60';

export function HomeSkeleton() {
  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className={`${shimmer} h-4 w-24 rounded-full`} />
              <div className={`${shimmer} h-6 w-40 rounded-full`} />
            </div>
            <div className="flex items-center gap-3">
              <div className={`${shimmer} h-8 w-16 rounded-full`} />
              <div className={`${shimmer} h-8 w-16 rounded-full`} />
            </div>
          </div>
          <div className={`${shimmer} h-3 rounded-full`} />
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-5">
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={`chip-${index}`} className={`${shimmer} h-9 flex-1 rounded-full`} />
          ))}
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className={`${shimmer} h-5 w-40 rounded-full`} />
            <div className={`${shimmer} h-5 w-16 rounded-full`} />
          </div>

          {Array.from({ length: 3 }).map((_, index) => (
            <div key={`card-${index}`} className="bg-card rounded-2xl p-4 shadow-card space-y-4">
              <div className={`${shimmer} h-5 w-48 rounded-full`} />
              <div className={`${shimmer} h-4 w-full rounded-full`} />
              <div className={`${shimmer} h-4 w-3/5 rounded-full`} />
              <div className="flex items-center justify-between pt-2">
                <div className={`${shimmer} h-3 w-16 rounded-full`} />
                <div className={`${shimmer} h-9 w-24 rounded-full`} />
              </div>
            </div>
          ))}
        </section>
      </main>

      <Navigation />
    </div>
  );
}
