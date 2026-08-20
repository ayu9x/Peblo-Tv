import { Play, Plus, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { CatalogueShow } from '../../types/catalog';
import { ImageWithFallback } from '../ui/ImageWithFallback';
import { LanguageBadge } from '../ui/LanguageUI';
import { useMyList } from '../../hooks/useMyList';
import { useLanguage } from '../../context/LanguageContext';

interface ShowHeroProps {
  show: CatalogueShow;
  totalEpisodes: number;
  totalSeasons: number;
  onPlay: () => void;
}

export function ShowHero({ show, totalEpisodes, totalSeasons }: ShowHeroProps) {
  const { isSaved, toggleShow } = useMyList();
  const { t } = useLanguage();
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

  return (
    <div className="relative w-full h-[60vh] md:h-[75vh] bg-[#0B0B0D]">
      <div className="absolute inset-0">
        <ImageWithFallback 
          src={show.artwork.banner} 
          alt={show.title} 
          type="banner" 
          className="w-full h-full object-cover rounded-none opacity-80" 
        />
      </div>
      
      {/* Gradients */}
      <div className="absolute inset-0 cinematic-gradient-left" />
      <div className="absolute inset-0 cinematic-gradient-bottom" />
      <div className="absolute inset-0 bg-black/20" /> {/* Extra darkening for readability */}
      
      {/* Content */}
      <div className="absolute bottom-[10%] left-[4%] md:left-14 w-full md:w-[60%] z-10 space-y-5 pr-4">
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white text-shadow-lg tracking-tight">
          {show.title}
        </h1>
        
        <div className="flex flex-wrap items-center gap-3 text-sm md:text-base font-medium text-white/90 text-shadow">
          <span className="text-[#46d369] font-bold">98% Match</span>
          <span className="text-white">{totalSeasons} {totalSeasons === 1 ? 'Season' : 'Seasons'}</span>
          <span className="text-white">{totalEpisodes} {totalEpisodes === 1 ? 'Episode' : 'Episodes'}</span>
          <span className="border border-white/40 px-1.5 py-0.5 rounded text-xs text-white/80">HD</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {show.categories.map(cat => (
            <span key={cat} className="text-[#A1A1AA] capitalize">{cat}</span>
          ))}
          <span className="text-[#A1A1AA] mx-2">•</span>
          {Array.from(allLanguages).map(lang => (
            <LanguageBadge key={lang} lang={lang} />
          ))}
        </div>
        
        {show.synopsis && (
          <p className="text-sm md:text-lg text-white max-w-3xl line-clamp-4 text-shadow-md leading-relaxed font-medium">
            {show.synopsis}
          </p>
        )}
        
        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <button 
            onClick={() => navigate(`/show/${show.slug}`, { state: { play: true } })}
            className="flex items-center justify-center gap-2 bg-white text-black px-6 md:px-8 py-2.5 md:py-3 rounded hover:bg-white/90 transition-colors font-semibold text-lg"
          >
            <Play className="w-5 h-5 fill-current" />
            {t('btn.play')}
          </button>
          <button 
            onClick={() => toggleShow(show.slug)}
            className="flex items-center justify-center gap-2 bg-[#222228]/80 text-white backdrop-blur-sm px-6 md:px-8 py-2.5 md:py-3 rounded hover:bg-[#222228] transition-colors font-semibold text-lg"
          >
            {saved ? <Check className="w-5 h-5 text-green-400" /> : <Plus className="w-5 h-5" />}
            {saved ? t('btn.added') : t('btn.mylist')}
          </button>
        </div>
      </div>
    </div>
  );
}
