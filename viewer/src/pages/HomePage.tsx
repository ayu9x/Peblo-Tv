import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchCatalogue, type Catalogue, type CatalogueShow } from '../api/client';
import HeroBillboard from '../components/home/HeroBillboard';
import ContentRow from '../components/home/ContentRow';
import ShowModal from '../components/home/ShowModal';
import { Loader2 } from 'lucide-react';

export default function HomePage() {
  const [selectedShow, setSelectedShow] = useState<CatalogueShow | null>(null);

  const { data: catalogue, isLoading, isError } = useQuery<Catalogue>({
    queryKey: ['catalogue'],
    queryFn: fetchCatalogue,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#e50914] animate-spin" />
      </div>
    );
  }

  if (isError || !catalogue) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center px-4 pt-20">
        <span className="text-6xl mb-4">📺</span>
        <h2 className="text-3xl font-bold mb-2">No Catalogue Available</h2>
        <p className="text-gray-400 max-w-md">
          The content catalogue hasn't been published yet.<br />
          Head to the CMS to publish your first catalogue.
        </p>
      </div>
    );
  }

  // Find the featured hero show
  const featuredSection = catalogue.sections.find((s) => s.section === 'featured');
  const heroShow = featuredSection?.shows[0];
  const sections = catalogue.sections;

  const handleShowClick = (show: CatalogueShow) => {
    setSelectedShow(show);
  };

  return (
    <div className="pb-20">
      {heroShow && (
        <HeroBillboard 
          show={heroShow} 
          onPlayClick={() => handleShowClick(heroShow)}
          onMoreInfoClick={() => handleShowClick(heroShow)}
        />
      )}

      <div className="relative z-20 -mt-16 md:-mt-32 pb-12 flex flex-col gap-2 md:gap-4">
        {sections.map((section) => (
          <ContentRow
            key={section.section}
            title={section.section.charAt(0).toUpperCase() + section.section.slice(1)}
            shows={section.shows}
            onShowClick={handleShowClick}
          />
        ))}
      </div>

      {selectedShow && (
        <ShowModal 
          show={selectedShow} 
          onClose={() => setSelectedShow(null)} 
        />
      )}
    </div>
  );
}
