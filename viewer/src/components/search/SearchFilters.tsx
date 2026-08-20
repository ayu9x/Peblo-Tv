interface FiltersState {
  category: string;
  language: string;
  section: string;
}

interface SearchFiltersProps {
  filters: FiltersState;
  onChange: (key: keyof FiltersState, value: string) => void;
  onClear: () => void;
}

export function SearchFilters({ filters, onChange, onClear }: SearchFiltersProps) {
  const categories = ['action', 'adventure', 'kids', 'comedy', 'educational', 'drama'];
  const languages = [{ code: 'en', label: 'English' }, { code: 'hi', label: 'Hindi' }];
  const sections = ['featured', 'trending', 'new', 'default'];

  const hasActiveFilters = filters.category || filters.language || filters.section;

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full">
      <div className="flex flex-wrap gap-3">
        <select
          value={filters.category}
          onChange={(e) => onChange('category', e.target.value)}
          className="bg-[#18181D] border border-white/10 text-white text-sm rounded-md px-3 py-2 outline-none focus:border-[#e50914] appearance-none cursor-pointer"
        >
          <option value="">Category</option>
          {categories.map(c => (
            <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
          ))}
        </select>

        <select
          value={filters.language}
          onChange={(e) => onChange('language', e.target.value)}
          className="bg-[#18181D] border border-white/10 text-white text-sm rounded-md px-3 py-2 outline-none focus:border-[#e50914] appearance-none cursor-pointer"
        >
          <option value="">Language</option>
          {languages.map(l => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>

        <select
          value={filters.section}
          onChange={(e) => onChange('section', e.target.value)}
          className="bg-[#18181D] border border-white/10 text-white text-sm rounded-md px-3 py-2 outline-none focus:border-[#e50914] appearance-none cursor-pointer"
        >
          <option value="">Section</option>
          {sections.map(s => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>

      {hasActiveFilters && (
        <button
          onClick={onClear}
          className="text-sm text-[#A1A1AA] hover:text-white transition-colors underline underline-offset-2"
        >
          Clear Filters
        </button>
      )}
    </div>
  );
}
