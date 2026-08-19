import { useRef, useState } from 'react';
import { Play, Plus, ThumbsUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { type CatalogueShow, getImageUrl } from '../../api/client';

interface ContentRowProps {
  title: string;
  shows: CatalogueShow[];
  onShowClick: (show: CatalogueShow) => void;
}

export default function ContentRow({ title, shows, onShowClick }: ContentRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [isMoved, setIsMoved] = useState(false);

  const handleClick = (direction: 'left' | 'right') => {
    setIsMoved(true);
    if (rowRef.current) {
      const { scrollLeft, clientWidth } = rowRef.current;
      const scrollTo = direction === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth;
      rowRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  return (
    <div className="relative px-[4%] md:px-14 pb-12 group/row">
      <h2 className="text-xl md:text-2xl font-bold mb-3 md:mb-4 text-[#e5e5e5] hover:text-white transition-colors cursor-pointer flex items-center group/title">
        {title}
        <span className="text-[#54b9c5] text-sm font-bold ml-3 opacity-0 group-hover/title:opacity-100 transition-opacity flex items-center -translate-x-2 group-hover/title:translate-x-0 duration-300">
          Explore All <ChevronRight className="w-4 h-4 ml-1" />
        </span>
      </h2>

      <div className="relative">
        <button
          className={`absolute left-0 top-0 bottom-0 w-[4%] md:w-14 bg-black/50 hover:bg-black/70 z-40 flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 -translate-x-full md:translate-x-[-100%] rounded-r ${!isMoved ? 'hidden' : ''}`}
          onClick={() => handleClick('left')}
        >
          <ChevronLeft className="w-8 h-8 text-white scale-125 md:scale-150" />
        </button>

        <div 
          ref={rowRef}
          className="flex items-center gap-2 overflow-x-auto overflow-y-visible hide-scrollbar py-4 -my-4 px-1 -mx-1"
        >
          {shows.map((show) => (
            <HoverCard key={show.slug} show={show} onClick={() => onShowClick(show)} />
          ))}
        </div>

        <button
          className="absolute right-0 top-0 bottom-0 w-[4%] md:w-14 bg-black/50 hover:bg-black/70 z-40 flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 translate-x-full md:translate-x-[100%] rounded-l"
          onClick={() => handleClick('right')}
        >
          <ChevronRight className="w-8 h-8 text-white scale-125 md:scale-150" />
        </button>
      </div>
    </div>
  );
}

function HoverCard({ show, onClick }: { show: CatalogueShow; onClick: () => void }) {
  const [isHovered, setIsHovered] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const bannerUrl = show.artwork?.banner ? getImageUrl(show.artwork.banner) : '';
  const posterUrl = show.artwork?.poster ? getImageUrl(show.artwork.poster) : '';
  const imageUrl = bannerUrl || posterUrl; // Prefer banner for rows

  const handleMouseEnter = () => {
    timeoutRef.current = setTimeout(() => {
      setIsHovered(true);
    }, 400); // Netflix typically waits a moment before popping up
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsHovered(false);
  };

  return (
    <div 
      className="relative flex-none w-[150px] sm:w-[200px] md:w-[250px] lg:w-[300px] aspect-video rounded-md cursor-pointer transition-transform duration-300"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
    >
      {/* Base Card */}
      <div className="w-full h-full rounded-md overflow-hidden bg-[#2f2f2f]">
        {imageUrl ? (
          <img src={imageUrl} alt={show.title} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-4 text-center">
            <span className="font-bold text-sm">{show.title}</span>
          </div>
        )}
      </div>

      {/* Hover Popup */}
      {isHovered && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] bg-[#181818] rounded-md shadow-[0_8px_30px_rgb(0,0,0,0.7)] z-50 overflow-hidden transform transition-all duration-300 scale-100 animate-in zoom-in-95">
          <div className="w-full aspect-video bg-[#2f2f2f] relative">
            {imageUrl ? (
              <img src={imageUrl} alt={show.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-4 text-center">
                <span className="font-bold">{show.title}</span>
              </div>
            )}
            <div className="absolute bottom-0 inset-x-0 h-1/3 bg-gradient-to-t from-[#181818] to-transparent" />
          </div>
          
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <button className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-white text-black flex items-center justify-center hover:bg-white/80 transition-colors">
                  <Play className="w-4 h-4 md:w-5 md:h-5 fill-black ml-1" />
                </button>
                <button className="w-8 h-8 md:w-10 md:h-10 rounded-full border-2 border-white/50 text-white flex items-center justify-center hover:border-white transition-colors bg-black/40">
                  <Plus className="w-4 h-4 md:w-5 md:h-5" />
                </button>
                <button className="w-8 h-8 md:w-10 md:h-10 rounded-full border-2 border-white/50 text-white flex items-center justify-center hover:border-white transition-colors bg-black/40">
                  <ThumbsUp className="w-4 h-4 md:w-4 md:h-4" />
                </button>
              </div>
              <button className="w-8 h-8 md:w-10 md:h-10 rounded-full border-2 border-white/50 text-white flex items-center justify-center hover:border-white transition-colors bg-black/40">
                <ChevronDown className="w-5 h-5 md:w-6 md:h-6" />
              </button>
            </div>
            
            <div className="flex items-center gap-2 text-xs md:text-sm">
              <span className="text-[#46d369] font-bold">98% Match</span>
              <span className="border border-white/40 px-1 text-[10px] md:text-xs text-white/80">TV-MA</span>
              <span className="text-white">{show.seasons.length} Seasons</span>
              <span className="border border-white/40 px-1 text-[8px] md:text-[10px] rounded text-white/80">HD</span>
            </div>
            
            <div className="flex items-center gap-1.5 flex-wrap">
              {show.categories.slice(0, 3).map((cat, i) => (
                <div key={cat} className="flex items-center text-[10px] md:text-xs text-white/90">
                  {i > 0 && <span className="w-1 h-1 rounded-full bg-white/40 mx-1.5" />}
                  {cat}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
