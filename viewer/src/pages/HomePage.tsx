import { useCatalog } from '../hooks/useCatalog';
import { Hero } from '../components/home/Hero';
import { ContentRow } from '../components/home/ContentRow';
import { Top10Row } from '../components/home/Top10Row';
import { HeroSkeleton, ContentRowSkeleton } from '../components/ui/Skeleton';
import { ErrorState, EmptyState } from '../components/ui/States';

export default function HomePage() {
  const { data: catalogue, isLoading, isError, refetch } = useCatalog();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0B0D]">
        <HeroSkeleton />
        <div className="mt-12">
          <ContentRowSkeleton />
          <ContentRowSkeleton />
          <ContentRowSkeleton />
        </div>
      </div>
    );
  }

  if (isError) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  if (!catalogue || catalogue.sections.length === 0 || catalogue.total_shows === 0) {
    return <EmptyState />;
  }

  // Find the first show in the catalogue to feature in the Hero
  const featuredShow = catalogue.sections[0]?.shows[0];

  return (
    <div className="min-h-screen bg-[#0B0B0D] pb-16">
      {featuredShow && <Hero show={featuredShow} />}
      
      <div className="relative z-20 space-y-8 md:space-y-12 pt-8">
        {catalogue.sections.map((section, index) => {
          if (section.shows.length === 0) return null;
          
          const title = section.section === 'default' ? 'Popular on Peblo TV' : section.section.charAt(0).toUpperCase() + section.section.slice(1);
          
          // Make the second row (index 1) a "Top 10" row just for demonstration
          if (index === 1) {
            return (
              <Top10Row 
                key={section.section} 
                title={`Top 10 in your country today`} 
                shows={section.shows} 
              />
            );
          }

          return (
            <ContentRow 
              key={section.section} 
              title={title} 
              shows={section.shows} 
            />
          );
        })}
      </div>
    </div>
  );
}
