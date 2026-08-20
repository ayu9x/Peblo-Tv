export interface CatalogueArtwork {
  [key: string]: string; // "banner", "poster", "thumbnail", etc.
}

export interface CatalogueEpisode {
  episode_number: number;
  episode_title: string;
  duration_seconds: number;
  languages: string[];
  content_group: string;
  is_trailer: boolean;
  artwork: CatalogueArtwork;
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
  artwork: CatalogueArtwork;
  created_at?: string;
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
