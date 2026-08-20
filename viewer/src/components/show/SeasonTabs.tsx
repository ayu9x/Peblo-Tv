import type { CatalogueSeason } from '../../types/catalog';

interface SeasonTabsProps {
  seasons: CatalogueSeason[];
  selectedSeason: number;
  onSelect: (seasonNumber: number) => void;
  hasTrailers: boolean;
}

export function SeasonTabs({ seasons, selectedSeason, onSelect, hasTrailers }: SeasonTabsProps) {
  return (
    <div className="flex items-center gap-6 border-b border-white/10 mb-6 overflow-x-auto hide-scrollbar">
      {seasons.map((season) => (
        <button
          key={season.season_number}
          className={`py-4 text-lg font-medium transition-colors whitespace-nowrap border-b-2 relative -mb-[2px] ${
            selectedSeason === season.season_number
              ? 'text-white border-[#e50914]'
              : 'text-[#A1A1AA] border-transparent hover:text-white'
          }`}
          onClick={() => onSelect(season.season_number)}
        >
          Season {season.season_number}
        </button>
      ))}
      {hasTrailers && (
        <button
          className={`py-4 text-lg font-medium transition-colors whitespace-nowrap border-b-2 relative -mb-[2px] ${
            selectedSeason === 0
              ? 'text-white border-[#e50914]'
              : 'text-[#A1A1AA] border-transparent hover:text-white'
          }`}
          onClick={() => onSelect(0)}
        >
          Trailers & Extras
        </button>
      )}
    </div>
  );
}
