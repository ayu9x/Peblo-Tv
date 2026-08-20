import { useState } from 'react';
import { useCatalogSearch } from '../hooks/useCatalog';
import { SearchBar } from '../components/search/SearchBar';
import { SearchFilters } from '../components/search/SearchFilters';
import { SearchResults } from '../components/search/SearchResults';
import { Search } from 'lucide-react';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    language: '',
    section: '',
  });

  const activeFilters = {
    q: query,
    ...filters
  };

  const { data: results, isLoading } = useCatalogSearch(activeFilters);

  const handleFilterChange = (key: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setFilters({ category: '', language: '', section: '' });
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] pt-32 px-[4%] md:px-14 pb-20">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <div className="flex flex-col gap-6">
          <SearchBar onSearch={setQuery} initialValue={query} />
          
          <div className="w-full max-w-4xl mx-auto bg-[#121216] p-4 rounded-xl border border-white/5">
            <SearchFilters 
              filters={filters} 
              onChange={handleFilterChange} 
              onClear={handleClearFilters}
            />
          </div>
        </div>

        <div className="min-h-[40vh]">
          {(!query && !filters.category && !filters.language && !filters.section) ? (
            <div className="flex flex-col items-center justify-center text-center py-32 text-[#A1A1AA]">
              <Search className="w-12 h-12 mb-4 opacity-50" />
              <p className="text-xl">Find your next favorite show</p>
              <p className="mt-2 text-sm max-w-xs">Search by title, category, or explore our collections using filters.</p>
            </div>
          ) : (
            <SearchResults 
              results={results} 
              isLoading={isLoading} 
              searchQuery={query}
            />
          )}
        </div>
      </div>
    </div>
  );
}
