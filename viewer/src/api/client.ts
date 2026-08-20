import axios from 'axios';
import type { Catalogue, SearchResult } from '../types/catalog';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
});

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
