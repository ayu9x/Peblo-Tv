import { Link, useNavigate } from 'react-router-dom';
import { Play, Plus, Check, ThumbsUp, ChevronDown } from 'lucide-react';
import type { CatalogueShow } from '../../types/catalog';
import { ImageWithFallback } from '../ui/ImageWithFallback';
import { useMyList } from '../../hooks/useMyList';

interface Top10CardProps {
  show: CatalogueShow;
  rank: number;
}

export function Top10Card({ show, rank }: Top10CardProps) {
  const { isSaved, toggleShow } = useMyList();
  const navigate = useNavigate();
  const saved = isSaved(show.slug);

  return (
    <div className="relative group w-[180px] sm:w-[220px] md:w-[260px] lg:w-[300px] h-[150px] md:h-[220px] flex-none flex items-center pr-4">
      {/* Huge Outline Number */}
      <div className="w-[45%] h-full flex items-end justify-end shrink-0 z-0 select-none pointer-events-none relative right-[-10px] md:right-[-15px]">
        <span 
          className="text-[120px] md:text-[200px] font-black leading-[0.7] tracking-tighter"
          style={{ 
            color: 'black', 
            WebkitTextStroke: '4px #595959',
            textShadow: '2px 2px 4px rgba(0,0,0,0.5)'
          }}
        >
          {rank}
        </span>
      </div>

      {/* Base Image (Static) */}
      <div className="w-[55%] h-full aspect-[2/3] rounded-md overflow-hidden bg-[#18181D] z-10 shrink-0 shadow-xl border border-transparent">
        <ImageWithFallback 
          src={show.artwork.poster} 
          alt={show.title} 
          type="poster" 
          className="w-full h-full object-cover"
        />
      </div>

      {/* Hover Expandable Card (Same as ShowCard, positioned over the poster) */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[70%] aspect-[2/3] rounded-md shadow-[0_0_20px_rgba(0,0,0,0.8)] opacity-0 group-hover:opacity-100 invisible group-hover:visible transition-all duration-300 delay-300 transform group-hover:scale-[1.3] z-50 bg-[#141414] origin-right">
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
                className="w-7 h-7 bg-white rounded-full flex items-center justify-center hover:bg-white/80 transition-colors shadow-sm"
              >
                <Play className="w-4 h-4 text-black ml-0.5" fill="currentColor" />
              </button>
              <button 
                onClick={(e) => { e.preventDefault(); toggleShow(show.slug); }}
                className="w-7 h-7 bg-[#2a2a2a] border-2 border-white/50 rounded-full flex items-center justify-center hover:border-white transition-colors"
              >
                {saved ? <Check className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4 text-white" />}
              </button>
              <button className="w-7 h-7 bg-[#2a2a2a] border-2 border-white/50 rounded-full flex items-center justify-center hover:border-white transition-colors">
                <ThumbsUp className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
            <Link 
              to={`/show/${show.slug}`}
              className="w-7 h-7 bg-[#2a2a2a] border-2 border-white/50 rounded-full flex items-center justify-center hover:border-white transition-colors"
            >
              <ChevronDown className="w-4 h-4 text-white" />
            </Link>
          </div>

          {/* Metadata */}
          <div className="flex items-center gap-2 text-[10px] font-semibold mb-2">
            <span className="text-[#46d369]">Match 98%</span>
            <span className="px-1.5 py-0.5 border border-[#808080] text-[#A1A1AA] rounded-sm">U/A 13+</span>
            <span>{show.seasons.length} S</span>
          </div>

          {/* Genres */}
          <div className="flex items-center gap-1.5 flex-wrap text-[9px] text-white/90">
            {show.categories.slice(0, 2).map((cat, i) => (
              <span key={cat} className="capitalize flex items-center gap-1.5">
                {cat}
                {i < Math.min(show.categories.length, 2) - 1 && <span className="text-[#646464] text-[10px] leading-none">•</span>}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
