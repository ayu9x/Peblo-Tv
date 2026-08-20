import { Play } from 'lucide-react';
import type { CatalogueEpisode } from '../../types/catalog';
import { ImageWithFallback } from '../ui/ImageWithFallback';

interface EpisodeCardProps {
  episode: CatalogueEpisode;
  selectedLanguage: string;
  onClick: (episode: CatalogueEpisode) => void;
}

export function EpisodeCard({ episode, selectedLanguage, onClick }: EpisodeCardProps) {
  const hasLanguage = episode.languages.includes(selectedLanguage);
  const minutes = Math.floor(episode.duration_seconds / 60);

  return (
    <div className={`flex flex-col sm:flex-row gap-4 p-4 rounded-lg transition-colors hover:bg-[#222228] group ${!hasLanguage ? 'opacity-50' : ''}`}>
      {/* Thumbnail */}
      <button 
        onClick={() => onClick(episode)}
        className="relative w-full sm:w-48 md:w-56 lg:w-64 flex-shrink-0 rounded-md overflow-hidden bg-[#18181D] focus:outline-none focus:ring-2 focus:ring-white"
      >
        <ImageWithFallback 
          src={episode.artwork.thumbnail} 
          alt={episode.episode_title} 
          type="thumbnail" 
        />
        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 bg-black/60 rounded-full flex items-center justify-center border-2 border-white">
            <Play className="w-6 h-6 text-white fill-current ml-1" />
          </div>
        </div>
        <div className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-xs font-medium text-white">
          {minutes}m
        </div>
      </button>

      {/* Details */}
      <div className="flex-grow flex flex-col justify-center">
        <div className="flex justify-between items-start mb-2">
          <h4 className="text-lg font-medium text-white">
            <span className="text-[#A1A1AA] mr-2">{episode.episode_number}.</span>
            {episode.episode_title}
          </h4>
        </div>
        
        <p className="text-sm text-[#A1A1AA] line-clamp-3 mb-3">
          A short description of this episode could go here. This shows what happens in episode {episode.episode_number}.
        </p>

        <div className="flex items-center gap-2 mt-auto">
          {episode.languages.map((l) => (
            <span
              key={l}
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                l === selectedLanguage 
                  ? 'bg-white text-black' 
                  : 'bg-white/10 text-white border border-white/10'
              }`}
            >
              {l}
            </span>
          ))}
        </div>
        
        {!hasLanguage && (
          <p className="text-xs text-[#e50914] mt-2">
            Not available in selected language
          </p>
        )}
      </div>
    </div>
  );
}

interface TrailerCardProps {
  episode: CatalogueEpisode;
  onClick: (episode: CatalogueEpisode) => void;
}

export function TrailerCard({ episode, onClick }: TrailerCardProps) {
  const minutes = Math.floor(episode.duration_seconds / 60);

  return (
    <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-lg transition-colors hover:bg-[#222228] group">
      <button 
        onClick={() => onClick(episode)}
        className="relative w-full sm:w-48 md:w-56 lg:w-64 flex-shrink-0 rounded-md overflow-hidden bg-[#18181D] focus:outline-none focus:ring-2 focus:ring-white"
      >
        <ImageWithFallback 
          src={episode.artwork.thumbnail} 
          alt={episode.episode_title} 
          type="thumbnail" 
        />
        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 bg-black/60 rounded-full flex items-center justify-center border-2 border-white">
            <Play className="w-6 h-6 text-white fill-current ml-1" />
          </div>
        </div>
        <div className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-xs font-medium text-white">
          {minutes}m
        </div>
      </button>
      <div className="flex-grow flex flex-col justify-center">
        <h4 className="text-lg font-medium text-white mb-2">
          {episode.episode_title}
        </h4>
        <div className="flex items-center gap-2 mt-auto">
          {episode.languages.map((l) => (
            <span
              key={l}
              className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider bg-white/10 text-white border border-white/10"
            >
              {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
