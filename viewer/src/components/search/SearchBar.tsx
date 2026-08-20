import { Search, X } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { useState, useEffect } from 'react';

interface SearchBarProps {
  onSearch: (q: string) => void;
  initialValue?: string;
}

export function SearchBar({ onSearch, initialValue = '' }: SearchBarProps) {
  const [value, setValue] = useState(initialValue);
  const debouncedValue = useDebounce(value, 400);

  useEffect(() => {
    onSearch(debouncedValue);
  }, [debouncedValue, onSearch]);

  return (
    <div className="relative max-w-2xl mx-auto w-full group">
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
        <Search className="h-6 w-6 text-[#A1A1AA] group-focus-within:text-[#e50914] transition-colors" />
      </div>
      <input
        type="text"
        className="block w-full pl-12 pr-12 py-4 bg-[#18181D] border border-white/10 rounded-full text-white placeholder-[#A1A1AA] focus:ring-2 focus:ring-[#e50914]/50 focus:border-[#e50914] transition-all outline-none text-lg"
        placeholder="Search shows, episodes, or categories..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
      />
      {value && (
        <button
          className="absolute inset-y-0 right-0 pr-4 flex items-center text-[#A1A1AA] hover:text-white"
          onClick={() => setValue('')}
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
