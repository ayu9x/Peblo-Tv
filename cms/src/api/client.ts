import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auth token injection
export function setAuthToken(token: string) {
  api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

export function getImageUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http')) return pathOrUrl;
  return `${API_BASE}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

// Types
export interface Show {
  id: number;
  title: string;
  slug: string;
  synopsis: string | null;
  section: string | null;
  categories: string[];
  status: string;
  episode_count?: number;
  languages?: string[];
  seasons?: Season[];
  artworks?: Artwork[];
  created_at: string;
  updated_at: string;
}

export interface Season {
  id: number;
  show_id: number;
  season_number: number;
  episodes: Episode[];
  created_at: string;
}

export interface Episode {
  id: number;
  show_id: number;
  season_id: number;
  episode_number: number;
  episode_title: string;
  duration_seconds: number | null;
  language: string;
  content_group: string;
  status: string;
  artworks: Artwork[];
  created_at: string;
  updated_at: string;
}

export interface Artwork {
  id: number;
  show_id: number;
  episode_id: number | null;
  artwork_type: string;
  storage_path: string;
  original_filename: string | null;
  file_size_bytes: number;
  width: number;
  height: number;
  content_type: string;
  url?: string;
  created_at: string;
}

export interface PaginatedShows {
  items: Show[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ValidationIssue {
  level: string;
  show_title: string;
  show_slug: string;
  show_id: number;
  episode_id: number | null;
  episode_title: string | null;
  message: string;
  suggestion: string;
}

export interface ValidationReport {
  is_publishable: boolean;
  blocking_count: number;
  warning_count: number;
  issues: ValidationIssue[];
}

export interface PublishRun {
  id: number;
  triggered_by: string;
  started_at: string;
  finished_at: string | null;
  status: string;
  show_count: number | null;
  episode_count: number | null;
  catalogue_path: string | null;
  catalogue_version: number | null;
  error_message: string | null;
}

// API functions

// Shows
export async function fetchShows(params: {
  q?: string;
  section?: string;
  status?: string;
  language?: string;
  page?: number;
  page_size?: number;
}): Promise<PaginatedShows> {
  const { data } = await api.get('/admin/shows', { params });
  return data;
}

export async function fetchShow(id: number): Promise<Show> {
  const { data } = await api.get(`/admin/shows/${id}`);
  return data;
}

export async function createShow(show: Partial<Show>): Promise<Show> {
  const { data } = await api.post('/admin/shows', show);
  return data;
}

export async function updateShow(id: number, show: Partial<Show>): Promise<Show> {
  const { data } = await api.put(`/admin/shows/${id}`, show);
  return data;
}

export async function deleteShow(id: number): Promise<void> {
  await api.delete(`/admin/shows/${id}`);
}

// Episodes
export async function fetchEpisodes(params?: {
  show_id?: number;
  season_id?: number;
  status?: string;
  language?: string;
  q?: string;
  page?: number;
  page_size?: number;
}): Promise<Episode[]> {
  const { data } = await api.get('/admin/episodes', { params });
  return data;
}

export async function fetchEpisode(id: number): Promise<Episode> {
  const { data } = await api.get(`/admin/episodes/${id}`);
  return data;
}

export async function createEpisode(episode: {
  show_id: number;
  season_number: number;
  episode_number: number;
  episode_title: string;
  duration_seconds?: number;
  language: string;
  content_group: string;
  status?: string;
}): Promise<Episode> {
  const { data } = await api.post('/admin/episodes', episode);
  return data;
}

export async function updateEpisode(id: number, episode: Partial<Episode>): Promise<Episode> {
  const { data } = await api.put(`/admin/episodes/${id}`, episode);
  return data;
}

export async function deleteEpisode(id: number): Promise<void> {
  await api.delete(`/admin/episodes/${id}`);
}

// Artwork
export async function fetchArtworks(params?: { page?: number; page_size?: number }): Promise<Artwork[]> {
  const { data } = await api.get('/admin/artwork', { params });
  return data;
}

export async function uploadArtwork(formData: FormData): Promise<Artwork> {
  const { data } = await api.post('/admin/artwork/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

// Catalogue
export async function publishCatalogue(): Promise<PublishRun> {
  const { data } = await api.post('/admin/catalog/publish');
  return data;
}

export async function publishDryRun(): Promise<{ diff: string }> {
  const { data } = await api.post('/admin/catalog/publish/dry-run');
  return data;
}

export async function rollbackCatalogue(runId: number): Promise<PublishRun> {
  const { data } = await api.post(`/admin/catalog/publish/${runId}/rollback`);
  return data;
}

export async function fetchPublishRuns(params?: { page?: number; page_size?: number }): Promise<PublishRun[]> {
  const { data } = await api.get('/admin/catalog/runs', { params });
  return data;
}

export async function fetchAuditLogs(limit: number = 50): Promise<any[]> {
  const { data } = await api.get('/admin/audit-logs', { params: { limit } });
  return data;
}

// Validation
export async function fetchValidationReport(): Promise<ValidationReport> {
  const { data } = await api.get('/admin/validation-report');
  return data;
}

export default api;

export async function deleteArtwork(id: number): Promise<void> {
  await api.delete(`/admin/artworks/${id}`);
}

export interface AuditLog {
  id: number;
  entity_type: string;
  entity_id: number;
  action: string;
  changed_by: string;
  changed_at: string;
  changes: any | null;
}

export async function fetchAuditLogs(limit: number = 100): Promise<AuditLog[]> {
  const { data } = await api.get<AuditLog[]>('/admin/audit-logs', { params: { limit } });
  return data;
}
