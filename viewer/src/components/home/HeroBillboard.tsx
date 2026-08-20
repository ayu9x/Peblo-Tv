import { Play, Info } from 'lucide-react';
import type { CatalogueShow } from '../../types/catalog';
import { getImageUrl } from '../../api/client';

interface HeroBillboardProps {
  show: CatalogueShow;
  onPlayClick: () => void;
  onMoreInfoClick: () => void;
}

export default function HeroBillboard({ show, onPlayClick, onMoreInfoClick }: HeroBillboardProps) {
  const bgImage = show.artwork?.banner ? getImageUrl(show.artwork.banner) : '';

  return (
    <div 
      className="relative w-full h-[56.25vw] max-h-[85vh] min-h-[500px] mb-8 select-none cursor-pointer"
      onClick={onMoreInfoClick}
    >
      <div className="absolute inset-0 w-full h-full">
        {bgImage ? (
          <img
            src={bgImage}
            alt={show.title}
            className="w-full h-full object-cover"
            loading="eager"
          />
        ) : (
          <div className="w-full h-full bg-gray-900" />
        )}
        
        {/* Gradients to blend into the background */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[14.7vw] bg-gradient-to-t from-[#141414] via-[#141414]/50 to-transparent" />
      </div>

      <div className="absolute top-[30%] md:top-[40%] left-[4%] md:left-14 w-[90%] md:w-[40%] z-10 flex flex-col justify-end">
        <div className="flex items-center gap-2 mb-2 md:mb-4">
          <div className="flex gap-1">
            <div className="w-[3px] h-4 bg-[#e50914]" />
            <div className="w-[3px] h-4 bg-[#e50914]" />
            <div className="w-[3px] h-4 bg-[#e50914]" />
          </div>
          <span className="text-gray-300 font-bold tracking-widest text-xs md:text-sm shadow-black/50 drop-shadow-md">SERIES</span>
        </div>
        
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-4 text-shadow-lg leading-tight">
          {show.title}
        </h1>
        
        {show.synopsis && (
          <p className="text-base md:text-lg lg:text-xl text-white/90 text-shadow-md mb-6 line-clamp-3 md:line-clamp-4 max-w-2xl font-medium">
            {show.synopsis}
          </p>
        )}
        
        <div className="flex gap-3 mt-auto">
          <button 
            onClick={(e) => { e.stopPropagation(); onPlayClick(); }}
            className="flex items-center justify-center gap-2 px-6 md:px-8 py-2 md:py-3 bg-white hover:bg-white/80 text-black rounded font-bold text-lg transition-colors"
          >
            <Play className="w-6 h-6 fill-black" />
            Play
          </button>
          
          <button 
            onClick={(e) => { e.stopPropagation(); onMoreInfoClick(); }}
            className="flex items-center justify-center gap-2 px-6 md:px-8 py-2 md:py-3 bg-[#6d6d6eb3] hover:bg-[#6d6d6e66] text-white rounded font-bold text-lg transition-colors backdrop-blur-sm"
          >
            <Info className="w-6 h-6" />
            More Info
          </button>
        </div>
      </div>
    </div>
  );
}
