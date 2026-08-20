import { useQuery } from '@tanstack/react-query';
import { fetchCatalogue, searchCatalogue } from '../api/client';

export function useCatalog() {
  return useQuery({
    queryKey: ['catalogue'],
    queryFn: fetchCatalogue,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });
}

export function useCatalogSearch(filters: {
  q?: string;
  category?: string;
  language?: string;
  section?: string;
}) {
  return useQuery({
    queryKey: ['catalog-search', filters.q, filters.category, filters.language, filters.section],
    queryFn: () => searchCatalogue(filters),
    enabled: !!filters.q || !!filters.category || !!filters.language || !!filters.section,
    staleTime: 1000 * 60 * 2, // 2 minutes cache for search
  });
}
