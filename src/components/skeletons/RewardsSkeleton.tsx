import { Navigation } from '@/components/Navigation';

const shimmer = 'animate-pulse bg-muted/60';

export function RewardsSkeleton() {
  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div className={`${shimmer} h-7 w-32 rounded-full`} />
          <div className={`${shimmer} h-9 w-24 rounded-full`} />
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-8">
        {['Themes', 'Badges', 'Packs', 'Avatars'].map((section) => (
          <section key={section} className="space-y-4">
            <div className={`${shimmer} h-5 w-32 rounded-full`} />
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={`${section}-${index}`} className="bg-card rounded-2xl p-4 shadow-card space-y-4">
                  <div className={`${shimmer} h-12 w-full rounded-full`} />
                  <div className={`${shimmer} h-4 w-3/4 rounded-full`} />
                  <div className={`${shimmer} h-4 w-1/2 rounded-full`} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>

      <Navigation />
    </div>
  );
}
