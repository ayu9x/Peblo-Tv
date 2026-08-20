import { useNavigate } from 'react-router-dom';
import { useCatalog } from '../hooks/useCatalog';
import { getImageUrl } from '../api/client';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function LandingPage() {
  const navigate = useNavigate();
  const { data: catalogue } = useCatalog();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');

  // Extract up to 24 unique poster URLs for the background collage
  const posters = new Set<string>();
  if (catalogue) {
    catalogue.sections.forEach(section => {
      section.shows.forEach(show => {
        if (show.artwork.poster) {
          posters.add(getImageUrl(show.artwork.poster));
        }
      });
    });
  }
  const posterArray = Array.from(posters).slice(0, 24);

  // If we don't have enough real posters, duplicate them to fill the grid
  const gridPosters = posterArray.length > 0 
    ? Array(24).fill(null).map((_, i) => posterArray[i % posterArray.length])
    : [];

  const handleGetStarted = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/login', { state: { email } });
  };

  return (
    <div className="relative min-h-screen bg-black overflow-hidden flex flex-col justify-center items-center text-center">
      {/* Background Collage */}
      <div className="absolute inset-0 z-0 opacity-40">
        <div className="w-[150vw] h-[150vh] -translate-x-[25vw] -translate-y-[25vh] rotate-[-8deg] scale-110">
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 opacity-70">
            {gridPosters.map((url, i) => (
              <img 
                key={i} 
                src={url} 
                alt="" 
                className="w-full aspect-[2/3] object-cover rounded-md"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Dark Overlay Gradients */}
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-black via-black/80 to-black/40" />
      <div className="absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-black/50 to-black/90" />

      {/* Main Content */}
      <div className="relative z-20 w-full max-w-4xl px-[4%] md:px-14 flex flex-col items-center">
        <h1 className="text-4xl md:text-5xl lg:text-[4rem] font-black text-white leading-tight mb-4 drop-shadow-2xl">
          {t('landing.title')}
        </h1>
        <p className="text-xl md:text-2xl font-medium text-white mb-6 drop-shadow-lg">
          {t('landing.subtitle')}
        </p>
        <p className="text-base md:text-lg text-white mb-6 drop-shadow-md">
          {t('landing.cta')}
        </p>

        <form onSubmit={handleGetStarted} className="w-full max-w-2xl flex flex-col sm:flex-row gap-2 md:gap-0 justify-center">
          <div className="flex-grow">
            <input 
              type="email" 
              placeholder={t('auth.email')} 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 md:h-16 px-4 md:px-6 rounded-md sm:rounded-r-none sm:rounded-l-md border border-white/30 bg-black/60 text-white placeholder-white/70 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-transparent transition-all text-base md:text-lg"
            />
          </div>
          <button 
            type="submit"
            className="h-12 md:h-16 px-6 md:px-8 bg-[#e50914] text-white font-bold text-lg md:text-2xl rounded-md sm:rounded-l-none sm:rounded-r-md hover:bg-[#f6121d] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {t('btn.getstarted')}
            <ChevronRight className="w-6 h-6 md:w-8 md:h-8" />
          </button>
        </form>
      </div>
    </div>
  );
}
