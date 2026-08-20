import type { SearchResult } from '../../types/catalog';
import { ShowCard } from '../show/ShowCard';

interface SearchResultsProps {
  results: SearchResult | undefined;
  isLoading: boolean;
  searchQuery: string;
}

export function SearchResults({ results, isLoading, searchQuery }: SearchResultsProps) {
  if (isLoading) {
    return (
      <div className="w-full mt-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="aspect-[2/3] bg-[#222228] animate-pulse rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  if (!results) return null;

  const shows = results.sections.flatMap(s => s.shows);

  if (shows.length === 0) {
    return (
      <div className="text-center py-20 mt-8">
        <p className="text-xl text-[#A1A1AA]">
          We couldn't find anything matching <br/>
          <span className="text-white font-semibold">"{searchQuery || 'your filters'}"</span>
        </p>
        <p className="mt-4 text-[#A1A1AA]/60">Try another search or adjust your filters.</p>
      </div>
    );
  }

  return (
    <div className="w-full mt-8">
      <h3 className="text-[#A1A1AA] text-sm font-medium mb-4">
        {shows.length} {shows.length === 1 ? 'result' : 'results'}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 gap-y-8">
        {shows.map(show => (
          <ShowCard key={show.slug} show={show} />
        ))}
      </div>
    </div>
  );
}
