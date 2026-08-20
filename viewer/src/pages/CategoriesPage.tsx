import { useMemo } from 'react';
import { useCatalog } from '../hooks/useCatalog';
import { ContentRow } from '../components/home/ContentRow';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/States';
import type { CatalogueShow } from '../types/catalog';

export default function CategoriesPage() {
  const { data: catalogue, isLoading, isError, refetch } = useCatalog();

  // Group all shows by category
  const categoriesMap = useMemo(() => {
    if (!catalogue) return new Map<string, CatalogueShow[]>();

    const map = new Map<string, CatalogueShow[]>();
    
    catalogue.sections.forEach(section => {
      section.shows.forEach(show => {
        show.categories.forEach(category => {
          const catLower = category.toLowerCase();
          if (!map.has(catLower)) {
            map.set(catLower, []);
          }
          // Avoid duplicates if a show appears in multiple sections
          if (!map.get(catLower)!.some(s => s.slug === show.slug)) {
            map.get(catLower)!.push(show);
          }
        });
      });
    });

    return map;
  }, [catalogue]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] pt-32 px-[4%]">
        <Skeleton className="h-8 w-64 mb-8" />
        <div className="space-y-12">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (isError) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  const sortedCategories = Array.from(categoriesMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .filter(([_, shows]) => shows.length > 0);

  return (
    <div className="min-h-screen bg-[#0B0B0D] pt-32 pb-20">
      <div className="max-w-[1400px] mx-auto px-[4%] md:px-14">
        <h1 className="text-3xl md:text-5xl font-bold text-white mb-2 tracking-tight">
          Browse by Category
        </h1>
        <p className="text-[#A1A1AA] mb-12 text-lg">
          Explore our entire library, organized by genre.
        </p>

        <div className="space-y-12 md:space-y-16">
          {sortedCategories.map(([category, shows]) => (
            <div key={category} className="animate-fade-in">
              <ContentRow 
                title={category.charAt(0).toUpperCase() + category.slice(1)} 
                shows={shows} 
              />
            </div>
          ))}

          {sortedCategories.length === 0 && (
             <div className="py-24 text-center text-[#A1A1AA]">
               No categories found.
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
