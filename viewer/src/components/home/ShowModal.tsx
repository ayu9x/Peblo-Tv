import { useEffect, useState } from 'react';
import { Play, Plus, ThumbsUp, X } from 'lucide-react';
import type { CatalogueShow } from '../../types/catalog';
import { getImageUrl } from '../../api/client';
import { useCatalog } from '../../hooks/useCatalog';
import { ShowCard } from '../show/ShowCard';

interface ShowModalProps {
  show: CatalogueShow;
  onClose: () => void;
}

export default function ShowModal({ show, onClose }: ShowModalProps) {
  const [isVisible, setIsVisible] = useState(false);
  const { data: catalogue } = useCatalog();
  
  useEffect(() => {
    setIsVisible(true);
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 300);
  };

  const bgImage = show.artwork?.banner ? getImageUrl(show.artwork.banner) : '';

  return (
    <div className="fixed inset-0 z-[100] flex justify-center overflow-y-auto overflow-x-hidden bg-black/70 backdrop-blur-sm p-0 md:p-8 hide-scrollbar">
      <div 
        className="absolute inset-0" 
        onClick={handleClose}
      />
      
      <div 
        className={`relative w-full md:w-[850px] bg-[#181818] md:rounded-xl shadow-2xl overflow-hidden my-auto transform transition-all duration-300 ${isVisible ? 'scale-100 opacity-100 translate-y-0' : 'scale-95 opacity-0 translate-y-8'}`}
      >
        <button 
          onClick={handleClose}
          className="absolute top-4 right-4 z-50 w-9 h-9 bg-[#181818] rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        
        {/* Hero Section */}
        <div className="relative aspect-video w-full">
          {bgImage ? (
            <img src={bgImage} alt={show.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-[#2f2f2f]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-transparent to-transparent" />
          
          <div className="absolute bottom-10 left-10 right-10">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 text-shadow-md">{show.title}</h2>
            <div className="flex gap-3">
              <button className="flex items-center justify-center gap-2 px-8 py-2 bg-white hover:bg-white/80 text-black rounded font-bold text-lg transition-colors">
                <Play className="w-6 h-6 fill-black" />
                Play
              </button>
              <button className="w-11 h-11 rounded-full border-2 border-white/50 text-white flex items-center justify-center hover:border-white transition-colors bg-black/40">
                <Plus className="w-6 h-6" />
              </button>
              <button className="w-11 h-11 rounded-full border-2 border-white/50 text-white flex items-center justify-center hover:border-white transition-colors bg-black/40">
                <ThumbsUp className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-10 text-white flex flex-col md:flex-row gap-8">
          <div className="flex-grow md:w-2/3 space-y-6">
            <div className="flex items-center gap-3 text-sm md:text-base">
              <span className="text-[#46d369] font-bold">98% Match</span>
              <span className="text-[#bcbcbc]">2026</span>
              <span className="border border-[#bcbcbc] px-1 text-xs rounded text-[#bcbcbc]">TV-MA</span>
              <span className="text-[#bcbcbc]">{show.seasons.length} Seasons</span>
              <span className="border border-[#bcbcbc] px-1 text-[10px] rounded text-[#bcbcbc]">HD</span>
            </div>

            <p className="text-sm md:text-base leading-relaxed text-white">
              {show.synopsis || "No description available for this show."}
            </p>
          </div>
          
          <div className="md:w-1/3 text-sm space-y-4">
            <div>
              <span className="text-[#777]">Cast: </span>
              <span className="text-white hover:underline cursor-pointer">Various Artists</span>
            </div>
            <div>
              <span className="text-[#777]">Genres: </span>
              <span className="text-white hover:underline cursor-pointer">
                {show.categories.join(', ')}
              </span>
            </div>
            <div>
              <span className="text-[#777]">This show is: </span>
              <span className="text-white hover:underline cursor-pointer">Exciting, Action-packed</span>
            </div>
          </div>
        </div>

        {/* Episodes Section */}
        <div className="px-10 pb-10">
          <div className="flex justify-between items-end mb-6">
            <h3 className="text-2xl font-bold text-white">Episodes</h3>
            <span className="text-lg text-white">Season 1</span>
          </div>
          
          <div className="space-y-4 border-t border-[#404040] pt-4">
            {show.seasons.find(s => s.season_number > 0)?.episodes.map((ep, i) => (
              <div key={i} className="flex gap-4 p-4 hover:bg-[#333] rounded-md transition-colors cursor-pointer group">
                <div className="text-2xl text-[#d2d2d2] font-medium flex items-center justify-center w-8">
                  {ep.episode_number}
                </div>
                <div className="w-[130px] h-[73px] flex-none rounded overflow-hidden relative">
                  {ep.artwork?.thumbnail ? (
                    <img src={getImageUrl(ep.artwork.thumbnail)} alt={ep.episode_title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-[#2f2f2f]" />
                  )}
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors flex items-center justify-center">
                    <Play className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md" />
                  </div>
                </div>
                <div className="flex-grow flex flex-col justify-center">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-base text-white font-medium">{ep.episode_title}</span>
                    <span className="text-sm text-[#d2d2d2]">{Math.floor(ep.duration_seconds / 60)}m</span>
                  </div>
                  <p className="text-sm text-[#d2d2d2] line-clamp-2">
                    Episode description goes here. This would typically be fetched from the API.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* More Like This Section */}
        {catalogue && (
          <div className="px-10 pb-10">
            <h3 className="text-2xl font-bold text-white mb-6">More Like This</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {catalogue.sections
                .flatMap(s => s.shows)
                .filter(s => s.slug !== show.slug && s.categories.some(c => show.categories.includes(c)))
                // get unique shows only
                .filter((v, i, a) => a.findIndex(t => (t.slug === v.slug)) === i)
                .slice(0, 6)
                .map(similarShow => (
                  <ShowCard key={similarShow.slug} show={similarShow} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
