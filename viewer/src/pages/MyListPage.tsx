import { useCatalog } from '../hooks/useCatalog';
import { useMyList } from '../hooks/useMyList';
import { ShowCard } from '../components/show/ShowCard';
import { ErrorState } from '../components/ui/States';
import { Skeleton } from '../components/ui/Skeleton';

export default function MyListPage() {
  const { data: catalogue, isLoading, isError, refetch } = useCatalog();
  const { savedShows, isLoaded } = useMyList();

  if (isLoading || !isLoaded) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] pt-32 px-[4%]">
        <Skeleton className="h-10 w-48 mb-8" />
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {[1,2,3,4,5,6].map(i => (
            <Skeleton key={i} className="aspect-[2/3] w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  // Find all saved shows from the catalog
  const allShows = catalogue?.sections.flatMap(s => s.shows) || [];
  
  // Create unique list of saved shows by filtering duplicates
  const uniqueShowsMap = new Map();
  allShows.forEach(show => {
    if (savedShows.includes(show.slug) && !uniqueShowsMap.has(show.slug)) {
      uniqueShowsMap.set(show.slug, show);
    }
  });

  const mySavedShowsList = Array.from(uniqueShowsMap.values());

  return (
    <div className="min-h-screen bg-[#0B0B0D] pt-32 pb-20">
      <div className="max-w-[1400px] mx-auto px-[4%] md:px-14">
        <h1 className="text-3xl md:text-5xl font-bold text-white mb-2 tracking-tight">
          My List
        </h1>
        <p className="text-[#A1A1AA] mb-12 text-lg">
          {mySavedShowsList.length} {mySavedShowsList.length === 1 ? 'Show' : 'Shows'} saved.
        </p>

        {mySavedShowsList.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-24 text-[#A1A1AA] bg-[#18181D] rounded-xl border border-white/5">
            <p className="text-xl mb-2">Your list is empty.</p>
            <p className="text-sm max-w-xs">Explore the catalogue and click the "My List" button to save shows here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4">
            {mySavedShowsList.map((show) => (
              <div key={show.slug} className="animate-fade-in">
                <ShowCard show={show} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
