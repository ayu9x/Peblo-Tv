import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchCatalogue, getImageUrl, type Catalogue, type CatalogueShow, type CatalogueEpisode } from '../api/client';

export default function ShowDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en');

  const { data: catalogue, isLoading, isError } = useQuery<Catalogue>({
    queryKey: ['catalogue'],
    queryFn: fetchCatalogue,
  });

  if (isLoading) {
    return (
      <div className="detail-page">
        <div className="detail-hero-skeleton shimmer" />
        <div className="detail-content-skeleton">
          <div className="skeleton-text shimmer" style={{ width: '60%', height: 32 }} />
          <div className="skeleton-text shimmer" style={{ width: '100%', height: 60 }} />
          <div className="skeleton-text shimmer" style={{ width: '40%', height: 24 }} />
        </div>
      </div>
    );
  }

  // Find the show across all sections
  let show: CatalogueShow | undefined;
  if (catalogue) {
    for (const section of catalogue.sections) {
      show = section.shows.find((s) => s.slug === slug);
      if (show) break;
    }
  }

  if (isError || !show) {
    return (
      <div className="netflix-empty-state" style={{ paddingTop: '140px' }}>
        <span className="empty-icon">🎬</span>
        <h2>Show Not Found</h2>
        <p>This show doesn't exist in the current catalogue.</p>
        <button className="btn-home" onClick={() => navigate('/')}>
          ← Back to Home
        </button>
      </div>
    );
  }

  // Filter out Season 0 (trailers) from main season list
  const regularSeasons = show.seasons.filter((s) => s.season_number > 0);
  const trailerSeason = show.seasons.find((s) => s.season_number === 0);

  // Set initial selected season
  if (selectedSeason === null && regularSeasons.length > 0) {
    setSelectedSeason(regularSeasons[0].season_number);
  }

  const currentSeason = regularSeasons.find((s) => s.season_number === selectedSeason);
  const bannerUrl = show.artwork?.banner ? getImageUrl(show.artwork.banner) : '';

  // Count total episodes
  const totalEpisodes = regularSeasons.reduce((acc, s) => acc + s.episodes.filter(e => !e.is_trailer).length, 0);

  return (
    <div className="detail-page">
      {/* ===== Cinematic Hero ===== */}
      <div className="detail-hero">
        {bannerUrl ? (
          <img src={bannerUrl} alt={show.title} className="detail-hero-image" loading="eager" />
        ) : (
          <div className="detail-hero-placeholder" />
        )}
        <div className="detail-hero-vignette" />
        <div className="detail-hero-content">
          <button className="btn-back-detail" onClick={() => navigate('/')}>
            ← Back
          </button>
          <h1 className="detail-hero-title">{show.title}</h1>
          <div className="detail-hero-buttons">
            <button className="btn-netflix btn-play">
              <span className="btn-icon">▶</span>
              Play
            </button>
            <button className="btn-netflix btn-more-info">
              <span className="btn-icon">+</span>
              My List
            </button>
          </div>
        </div>
      </div>

      {/* ===== Detail Body ===== */}
      <div className="detail-body-content">
        {/* Meta Grid */}
        <div className="detail-meta-grid">
          <div>
            {show.synopsis && <p className="detail-synopsis">{show.synopsis}</p>}
          </div>
          <div className="detail-meta-side">
            <p className="detail-meta-label">
              Categories: <span>{show.categories.map(c => c.charAt(0).toUpperCase() + c.slice(1)).join(', ')}</span>
            </p>
            <p className="detail-meta-label">
              Seasons: <span>{regularSeasons.length}</span>
            </p>
            <p className="detail-meta-label">
              Episodes: <span>{totalEpisodes}</span>
            </p>
            {show.section && (
              <p className="detail-meta-label">
                Section: <span style={{ textTransform: 'capitalize' }}>{show.section}</span>
              </p>
            )}
          </div>
        </div>

        {/* Trailer Section */}
        {trailerSeason && trailerSeason.episodes.length > 0 && (
          <div className="detail-trailer-section">
            <h3>🎬 Trailers & More</h3>
            <div className="episode-list-netflix">
              {trailerSeason.episodes.map((ep) => (
                <TrailerRow key={ep.content_group} episode={ep} />
              ))}
            </div>
          </div>
        )}

        {/* Season Tabs + Episodes */}
        {regularSeasons.length > 0 && (
          <div className="detail-seasons-section">
            <div className="detail-season-header">
              <div className="detail-season-tabs">
                {regularSeasons.map((season) => (
                  <button
                    key={season.season_number}
                    className={`season-tab-btn ${selectedSeason === season.season_number ? 'active' : ''}`}
                    onClick={() => setSelectedSeason(season.season_number)}
                  >
                    Season {season.season_number}
                  </button>
                ))}
              </div>
            </div>

            {/* Language Filter */}
            <div className="detail-lang-filter">
              <span className="detail-lang-label">Audio:</span>
              {['en', 'hi'].map((lang) => (
                <button
                  key={lang}
                  className={`detail-lang-btn ${selectedLanguage === lang ? 'active' : ''}`}
                  onClick={() => setSelectedLanguage(lang)}
                >
                  {lang === 'en' ? 'English' : 'Hindi'}
                </button>
              ))}
            </div>

            {/* Episode List */}
            {currentSeason && (
              <div className="episode-list-netflix">
                {currentSeason.episodes
                  .filter((ep) => !ep.is_trailer)
                  .map((ep) => (
                    <EpisodeRow
                      key={ep.content_group}
                      episode={ep}
                      selectedLanguage={selectedLanguage}
                    />
                  ))}

                {currentSeason.episodes.filter((ep) => !ep.is_trailer).length === 0 && (
                  <div className="netflix-empty-state" style={{ padding: '40px 16px' }}>
                    <p>No episodes in this season yet.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TrailerRow({ episode }: { episode: CatalogueEpisode }) {
  const thumbUrl = episode.artwork?.thumbnail ? getImageUrl(episode.artwork.thumbnail) : '';
  const minutes = Math.floor(episode.duration_seconds / 60);
  const seconds = String(episode.duration_seconds % 60).padStart(2, '0');

  return (
    <div className="episode-row-netflix is-trailer-row">
      <div className="ep-row-number">▶</div>
      <div className="ep-row-thumb">
        {thumbUrl ? (
          <img src={thumbUrl} alt={episode.episode_title} loading="lazy" />
        ) : (
          <div className="ep-row-thumb-placeholder">▶</div>
        )}
        <span className="ep-row-duration">{minutes}:{seconds}</span>
        <div className="ep-row-play-overlay">
          <div className="ep-play-circle">▶</div>
        </div>
      </div>
      <div className="ep-row-info">
        <div className="ep-row-header">
          <span className="ep-row-title">{episode.episode_title}</span>
          <span className="ep-row-time">{minutes}m</span>
        </div>
        <div className="ep-row-langs">
          {episode.languages.map((l) => (
            <span key={l} className="ep-lang-pill">{l.toUpperCase()}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function EpisodeRow({
  episode,
  selectedLanguage,
}: {
  episode: CatalogueEpisode;
  selectedLanguage: string;
}) {
  const thumbUrl = episode.artwork?.thumbnail ? getImageUrl(episode.artwork.thumbnail) : '';
  const hasLanguage = episode.languages.includes(selectedLanguage);
  const minutes = Math.floor(episode.duration_seconds / 60);
  const seconds = String(episode.duration_seconds % 60).padStart(2, '0');

  return (
    <div className={`episode-row-netflix ${!hasLanguage ? 'unavailable-row' : ''}`}>
      <div className="ep-row-number">{episode.episode_number}</div>
      <div className="ep-row-thumb">
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={episode.episode_title}
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="ep-row-thumb-placeholder">
            E{episode.episode_number}
          </div>
        )}
        <span className="ep-row-duration">{minutes}:{seconds}</span>
        <div className="ep-row-play-overlay">
          <div className="ep-play-circle">▶</div>
        </div>
      </div>
      <div className="ep-row-info">
        <div className="ep-row-header">
          <span className="ep-row-title">{episode.episode_title}</span>
          <span className="ep-row-time">{minutes}m</span>
        </div>
        <div className="ep-row-langs">
          {episode.languages.map((l) => (
            <span
              key={l}
              className={`ep-lang-pill ${l === selectedLanguage ? 'active' : ''}`}
            >
              {l.toUpperCase()}
            </span>
          ))}
        </div>
        {!hasLanguage && (
          <span className="ep-unavailable-msg">
            Not available in {selectedLanguage === 'en' ? 'English' : 'Hindi'}
          </span>
        )}
      </div>
    </div>
  );
}
