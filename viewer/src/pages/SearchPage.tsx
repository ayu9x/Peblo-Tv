import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { searchCatalogue, getImageUrl, type SearchResult, type CatalogueShow } from '../api/client';

const CATEGORIES = [
  'adventure', 'folk', 'friendship', 'india', 'language', 'learning',
  'maths', 'music', 'nature', 'reading', 'science', 'singalong',
  'stories', 'travel', 'values'
];

export default function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [language, setLanguage] = useState(searchParams.get('language') || '');

  const { data: results, isLoading } = useQuery<SearchResult>({
    queryKey: ['search', query, category, language],
    queryFn: () =>
      searchCatalogue({
        q: query || undefined,
        category: category || undefined,
        language: language || undefined,
      }),
    enabled: !!(query || category || language),
  });

  const allShows: CatalogueShow[] = [];
  results?.sections.forEach((section) => {
    section.shows.forEach((show) => allShows.push(show));
  });

  const handleSearch = (value: string) => {
    setQuery(value);
    const params: Record<string, string> = {};
    if (value) params.q = value;
    if (category) params.category = category;
    if (language) params.language = language;
    setSearchParams(params);
  };

  const updateFilter = (key: string, value: string) => {
    if (key === 'category') setCategory(value);
    if (key === 'language') setLanguage(value);
    const params: Record<string, string> = {};
    if (query) params.q = query;
    if (key === 'category' ? value : category) params.category = key === 'category' ? value : category;
    if (key === 'language' ? value : language) params.language = key === 'language' ? value : language;
    setSearchParams(params);
  };

  const hasFilters = !!(query || category || language);

  return (
    <div className="search-page-netflix">
      {/* Search Header */}
      <div className="search-header">
        {hasFilters && allShows.length > 0 ? (
          <h1>
            Results for <strong>{query || category || language}</strong>
          </h1>
        ) : (
          <h1>Browse All</h1>
        )}
      </div>

      {/* Search Input */}
      <div className="search-input-container">
        <span className="search-icon-inside">🔍</span>
        <input
          id="search-input"
          type="text"
          placeholder="Titles, categories, genres..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          className="search-input-netflix"
          autoFocus
        />
      </div>

      {/* Filters */}
      <div className="search-filters-bar">
        <select
          id="category-filter"
          value={category}
          onChange={(e) => updateFilter('category', e.target.value)}
          className="filter-select-netflix"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </option>
          ))}
        </select>
        <select
          id="language-filter"
          value={language}
          onChange={(e) => updateFilter('language', e.target.value)}
          className="filter-select-netflix"
        >
          <option value="">All Languages</option>
          <option value="en">English</option>
          <option value="hi">Hindi</option>
        </select>
      </div>

      {/* Results */}
      {isLoading && (
        <div className="search-skeleton-grid">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="search-card-skeleton-item shimmer" />
          ))}
        </div>
      )}

      {!hasFilters && (
        <div className="netflix-empty-state">
          <span className="empty-icon">🔍</span>
          <h3>Start Exploring</h3>
          <p>Search by title, or use the filters to discover shows.</p>
        </div>
      )}

      {hasFilters && !isLoading && allShows.length === 0 && (
        <div className="netflix-empty-state">
          <span className="empty-icon">😕</span>
          <h3>No matches found</h3>
          <p>Try different keywords or adjust your filters.</p>
        </div>
      )}

      {allShows.length > 0 && (
        <>
          <div className="search-results-meta">
            {results!.total_shows} show{results!.total_shows !== 1 ? 's' : ''} found
          </div>
          <div className="search-grid-netflix">
            {allShows.map((show) => (
              <SearchCard
                key={show.slug}
                show={show}
                onClick={() => navigate(`/show/${show.slug}`)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function SearchCard({ show, onClick }: { show: CatalogueShow; onClick: () => void }) {
  const bannerUrl = show.artwork?.banner ? getImageUrl(show.artwork.banner) : '';
  const posterUrl = show.artwork?.poster ? getImageUrl(show.artwork.poster) : '';
  const imageUrl = bannerUrl || posterUrl;

  return (
    <div className="search-card-netflix" onClick={onClick} role="button" tabIndex={0}>
      <div className="search-card-image">
        {imageUrl ? (
          <img src={imageUrl} alt={show.title} loading="lazy" />
        ) : (
          <div className="card-fallback">
            <span className="card-fallback-title">{show.title}</span>
          </div>
        )}
      </div>
      <div className="search-card-body">
        <h3>{show.title}</h3>
        {show.section && <span className="search-card-section-tag">{show.section}</span>}
        <div className="search-card-categories">
          {show.categories.slice(0, 3).map((cat) => (
            <span key={cat} className="search-card-cat">{cat}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
