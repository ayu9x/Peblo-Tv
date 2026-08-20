import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Plus, Check, ThumbsUp, ChevronDown } from 'lucide-react';
import type { CatalogueShow } from '../../types/catalog';
import { ImageWithFallback } from '../ui/ImageWithFallback';
import { useMyList } from '../../hooks/useMyList';

interface ShowCardProps {
  show: CatalogueShow;
}

export function ShowCard({ show }: ShowCardProps) {
  const { isSaved, toggleShow } = useMyList();
  const navigate = useNavigate();
  const saved = isSaved(show.slug);

  const allLanguages = new Set<string>();
  show.seasons.forEach(s => {
    s.episodes.forEach(e => {
      if (!e.is_trailer) {
        e.languages.forEach(l => allLanguages.add(l));
      }
    });
  });

  const [transformOrigin, setTransformOrigin] = useState<'center' | 'left' | 'right'>('center');
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      
      // If close to the left edge
      if (rect.left < 60) {
        setTransformOrigin('left');
      } 
      // If close to the right edge
      else if (viewportWidth - rect.right < 60) {
        setTransformOrigin('right');
      } 
      else {
        setTransformOrigin('center');
      }
    }
  };

  return (
    <div 
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      className="relative group w-[120px] sm:w-[150px] md:w-[180px] lg:w-[220px] aspect-[2/3] rounded-md flex-none"
    >
      {/* Base Image (Static) */}
      <div className="w-full h-full rounded-md overflow-hidden bg-[#18181D]">
        <ImageWithFallback 
          src={show.artwork.poster} 
          alt={show.title} 
          type="poster" 
          className="w-full h-full object-cover"
        />
      </div>

      {/* Hover Expandable Card */}
      <div 
        className="absolute top-0 left-0 w-full rounded-md shadow-[0_0_20px_rgba(0,0,0,0.8)] opacity-0 group-hover:opacity-100 invisible group-hover:visible transition-all duration-300 delay-300 transform group-hover:scale-125 z-50 bg-[#141414]"
        style={{ transformOrigin }}
      >
        {/* Aspect ratio container matching base, then expands downwards */}
        <Link to={`/show/${show.slug}`} className="block relative aspect-[16/9] w-full overflow-hidden rounded-t-md bg-[#18181D]">
          <ImageWithFallback 
            src={show.artwork.hero || show.artwork.poster} 
            alt={show.title} 
            type="banner" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
          <h3 className="absolute bottom-2 left-3 right-3 text-white font-bold text-sm line-clamp-1 text-shadow">
            {show.title}
          </h3>
        </Link>
        
        {/* Info Area */}
        <div className="p-3 text-white">
          {/* Action Buttons */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex gap-2">
              <button 
                onClick={(e) => { e.preventDefault(); navigate(`/show/${show.slug}`, { state: { play: true } }); }}
                className="w-7 h-7 md:w-8 md:h-8 bg-white rounded-full flex items-center justify-center hover:bg-white/80 transition-colors shadow-sm"
              >
                <Play className="w-4 h-4 md:w-5 md:h-5 text-black ml-0.5" fill="currentColor" />
              </button>
              <button 
                onClick={(e) => { e.preventDefault(); toggleShow(show.slug); }}
                className="w-7 h-7 md:w-8 md:h-8 bg-[#2a2a2a] border-2 border-white/50 rounded-full flex items-center justify-center hover:border-white transition-colors"
              >
                {saved ? <Check className="w-4 h-4 md:w-5 md:h-5 text-white" /> : <Plus className="w-4 h-4 md:w-5 md:h-5 text-white" />}
              </button>
              <button className="w-7 h-7 md:w-8 md:h-8 bg-[#2a2a2a] border-2 border-white/50 rounded-full flex items-center justify-center hover:border-white transition-colors">
                <ThumbsUp className="w-3.5 h-3.5 md:w-4 md:h-4 text-white" />
              </button>
            </div>
            <Link 
              to={`/show/${show.slug}`}
              className="w-7 h-7 md:w-8 md:h-8 bg-[#2a2a2a] border-2 border-white/50 rounded-full flex items-center justify-center hover:border-white transition-colors"
            >
              <ChevronDown className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </Link>
          </div>

          {/* Metadata */}
          <div className="flex items-center gap-2 text-[10px] md:text-xs font-semibold mb-2">
            <span className="text-[#46d369]">98% Match</span>
            <span className="px-1.5 py-0.5 border border-[#808080] text-[#A1A1AA] rounded-sm">U/A 13+</span>
            <span>{show.seasons.length} Seasons</span>
            <span className="px-1 border border-white/40 rounded-[3px] text-[8px] md:text-[9px]">HD</span>
          </div>

          {/* Genres */}
          <div className="flex items-center gap-1.5 flex-wrap text-[10px] md:text-[11px] text-white/90">
            {show.categories.slice(0, 3).map((cat, i) => (
              <span key={cat} className="capitalize flex items-center gap-1.5">
                {cat}
                {i < Math.min(show.categories.length, 3) - 1 && <span className="text-[#646464] text-xs leading-none">•</span>}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
