import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
});

// Types for the published catalogue
export interface CatalogueEpisode {
  episode_number: number;
  episode_title: string;
  duration_seconds: number;
  languages: string[];
  content_group: string;
  is_trailer: boolean;
  artwork: Record<string, string>;
}

export interface CatalogueSeason {
  season_number: number;
  episodes: CatalogueEpisode[];
}

export interface CatalogueShow {
  title: string;
  slug: string;
  synopsis: string | null;
  section: string;
  categories: string[];
  seasons: CatalogueSeason[];
  artwork: Record<string, string>;
}

export interface CatalogueSection {
  section: string;
  shows: CatalogueShow[];
}

export interface Catalogue {
  version: number;
  published_at: string;
  published_by: string;
  sections: CatalogueSection[];
  total_shows: number;
  total_episodes: number;
}

export interface SearchResult {
  sections: CatalogueSection[];
  total_shows: number;
  total_episodes: number;
  filters: {
    q: string | null;
    category: string | null;
    language: string | null;
    section: string | null;
  };
}

// Public API — NO admin endpoints
export async function fetchCatalogue(): Promise<Catalogue> {
  const { data } = await api.get('/catalog');
  return data;
}

export async function searchCatalogue(params: {
  q?: string;
  category?: string;
  language?: string;
  section?: string;
}): Promise<SearchResult> {
  const { data } = await api.get('/catalog/search', { params });
  return data;
}

export function getImageUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `${API_BASE}${path}`;
}

export default api;
