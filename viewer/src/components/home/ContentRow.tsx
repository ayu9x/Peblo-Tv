import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CatalogueShow } from '../../types/catalog';
import { ShowCard } from '../show/ShowCard';

interface ContentRowProps {
  title: string;
  shows: CatalogueShow[];
}

export function ContentRow({ title, shows }: ContentRowProps) {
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

  if (!shows || shows.length === 0) return null;

  return (
    <div className="relative px-[4%] md:px-14 pb-12 group/row">
      <h2 className="text-lg md:text-2xl font-bold mb-3 md:mb-4 text-white flex items-center group/title cursor-pointer transition-colors hover:text-[#e50914]">
        {title}
        <span className="text-[#e50914] text-xs md:text-sm font-bold ml-3 opacity-0 group-hover/title:opacity-100 transition-all -translate-x-2 group-hover/title:translate-x-0">
          Explore All &gt;
        </span>
      </h2>

      <div className="relative">
        <button
          className={`absolute left-0 top-0 bottom-0 w-[4%] md:w-12 bg-black/50 hover:bg-black/80 z-40 flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 -translate-x-full md:translate-x-[-100%] rounded-r ${!isMoved ? 'hidden' : ''}`}
          onClick={() => handleClick('left')}
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-8 h-8 text-white scale-125" />
        </button>

        <div 
          ref={rowRef}
          className="flex items-center gap-3 overflow-x-auto hide-scrollbar snap-x snap-mandatory"
        >
          {shows.map((show) => (
            <div key={show.slug} className="snap-start">
              <ShowCard show={show} />
            </div>
          ))}
        </div>

        <button
          className="absolute right-0 top-0 bottom-0 w-[4%] md:w-12 bg-black/50 hover:bg-black/80 z-40 flex items-center justify-center opacity-0 group-hover/row:opacity-100 transition-all duration-300 translate-x-full md:translate-x-[100%] rounded-l hidden md:flex"
          onClick={() => handleClick('right')}
          aria-label="Scroll right"
        >
          <ChevronRight className="w-8 h-8 text-white scale-125" />
        </button>
      </div>
    </div>
  );
}
