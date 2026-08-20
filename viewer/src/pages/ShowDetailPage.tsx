import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useCatalog } from '../hooks/useCatalog';
import { ShowHero } from '../components/show/ShowHero';
import { SeasonTabs } from '../components/show/SeasonTabs';
import { EpisodeCard, TrailerCard } from '../components/show/EpisodeCard';
import { VideoPlayer } from '../components/ui/VideoPlayer';
import { LanguageSelector } from '../components/ui/LanguageUI';
import { Skeleton, HeroSkeleton } from '../components/ui/Skeleton';
import { ErrorState, EmptyState } from '../components/ui/States';
import type { CatalogueEpisode } from '../types/catalog';

export default function ShowDetailPage() {
  const { slug } = useParams();
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en');
  const [playingEpisode, setPlayingEpisode] = useState<CatalogueEpisode | null>(null);

  const { data: catalogue, isLoading, isError, refetch } = useCatalog();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0B0D]">
        <HeroSkeleton />
        <div className="max-w-5xl mx-auto px-[4%] mt-12 space-y-6">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (isError) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  const show = catalogue?.sections.flatMap(s => s.shows).find(s => s.slug === slug);

  if (!show) {
    return <EmptyState title="Show Not Found" message="This show doesn't exist in the current catalogue." />;
  }

  // Filter out Season 0 (trailers)
  const regularSeasons = show.seasons.filter((s) => s.season_number > 0).sort((a,b) => a.season_number - b.season_number);
  const trailerSeason = show.seasons.find((s) => s.season_number === 0);
  const totalEpisodes = regularSeasons.reduce((acc, s) => acc + s.episodes.length, 0);

  // Initialize selected season
  if (selectedSeason === null) {
    if (regularSeasons.length > 0) setSelectedSeason(regularSeasons[0].season_number);
    else if (trailerSeason) setSelectedSeason(0);
  }

  // Aggregate languages from episodes to display in LanguageSelector
  const allLanguages = new Set<string>();
  show.seasons.forEach(s => {
    s.episodes.forEach(e => {
      if (!e.is_trailer) {
        e.languages.forEach(l => allLanguages.add(l));
      }
    });
  });

  const currentSeason = show.seasons.find((s) => s.season_number === selectedSeason);

  return (
    <div className="min-h-screen bg-[#0B0B0D] pb-24">
      {playingEpisode && (
        <VideoPlayer 
          title={show.title}
          episodeName={playingEpisode.episode_title}
          onClose={() => setPlayingEpisode(null)} 
        />
      )}
      <ShowHero 
        show={show} 
        totalEpisodes={totalEpisodes} 
        totalSeasons={regularSeasons.length} 
        onPlay={() => {
          if (regularSeasons.length > 0 && regularSeasons[0].episodes.length > 0) {
            setPlayingEpisode(regularSeasons[0].episodes[0]);
          }
        }}
      />
      
      <div className="max-w-5xl mx-auto px-[4%] mt-8 md:mt-16">
        
        <SeasonTabs 
          seasons={regularSeasons} 
          selectedSeason={selectedSeason ?? 1} 
          onSelect={setSelectedSeason} 
          hasTrailers={!!trailerSeason && trailerSeason.episodes.length > 0} 
        />

        {selectedSeason !== 0 && allLanguages.size > 0 && (
          <div className="mb-6">
            <LanguageSelector 
              languages={Array.from(allLanguages)} 
              selected={selectedLanguage} 
              onChange={setSelectedLanguage} 
            />
          </div>
        )}

        <div className="flex flex-col gap-4">
          {currentSeason?.episodes.map(ep => (
            selectedSeason === 0 ? (
              <TrailerCard key={ep.content_group} episode={ep} onClick={() => setPlayingEpisode(ep)} />
            ) : (
              <EpisodeCard 
                key={ep.content_group} 
                episode={ep} 
                selectedLanguage={selectedLanguage} 
                onClick={() => setPlayingEpisode(ep)}
              />
            )
          ))}

          {(!currentSeason || currentSeason.episodes.length === 0) && (
             <div className="py-12 text-center text-[#A1A1AA] bg-[#18181D] rounded-lg border border-white/5">
               <p>No episodes available.</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
