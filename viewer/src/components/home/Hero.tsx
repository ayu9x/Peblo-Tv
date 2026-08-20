import { Play, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CatalogueShow } from '../../types/catalog';
import { ImageWithFallback } from '../ui/ImageWithFallback';
import { LanguageBadge } from '../ui/LanguageUI';

interface HeroProps {
  show: CatalogueShow;
}

export function Hero({ show }: HeroProps) {
  // Aggregate languages from episodes to display in hero
  const allLanguages = new Set<string>();
  show.seasons.forEach(s => {
    s.episodes.forEach(e => {
      if (!e.is_trailer) {
        e.languages.forEach(l => allLanguages.add(l));
      }
    });
  });

  return (
    <div className="relative w-full h-[60vh] md:h-[75vh] bg-[#0B0B0D]">
      <div className="absolute inset-0">
        <ImageWithFallback 
          src={show.artwork.banner} 
          alt={show.title} 
          type="banner" 
          className="w-full h-full object-cover rounded-none" 
        />
      </div>
      
      {/* Gradients */}
      <div className="absolute inset-0 cinematic-gradient-left" />
      <div className="absolute inset-0 cinematic-gradient-bottom" />
      
      {/* Content */}
      <div className="absolute bottom-[10%] left-[4%] md:left-14 w-full md:w-[60%] z-10 space-y-4 pr-4">
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white text-shadow-lg tracking-tight">
          {show.title}
        </h1>
        
        <div className="flex flex-wrap items-center gap-3 text-sm md:text-base font-medium text-white/90 text-shadow">
          <span className="text-[#46d369]">New</span>
          {show.categories.slice(0, 2).map(cat => (
            <span key={cat} className="capitalize">{cat}</span>
          ))}
          <div className="flex gap-1.5 ml-2">
            {Array.from(allLanguages).slice(0, 3).map(lang => (
              <LanguageBadge key={lang} lang={lang} />
            ))}
          </div>
        </div>
        
        {show.synopsis && (
          <p className="text-sm md:text-lg text-white/80 max-w-2xl line-clamp-3 text-shadow-md leading-relaxed">
            {show.synopsis}
          </p>
        )}
        
        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <Link 
            to={`/show/${show.slug}`}
            className="flex items-center justify-center gap-2 bg-white text-black px-6 md:px-8 py-2.5 md:py-3 rounded hover:bg-white/90 transition-colors font-semibold text-lg"
          >
            <Play className="w-5 h-5 fill-current" />
            Watch Now
          </Link>
          <Link 
            to={`/show/${show.slug}`}
            className="flex items-center justify-center gap-2 bg-[#222228]/80 text-white backdrop-blur-sm px-6 md:px-8 py-2.5 md:py-3 rounded hover:bg-[#222228] transition-colors font-semibold text-lg"
          >
            <Info className="w-5 h-5" />
            More Info
          </Link>
        </div>
      </div>
    </div>
  );
}
