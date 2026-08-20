import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Menu, Home, Film, User, Plus, Bell, Pencil, HelpCircle } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useProfiles } from '../../context/ProfileContext';
import { useAuth } from '../../hooks/useAuth';
import { useCatalog } from '../../hooks/useCatalog';
import { getImageUrl } from '../../api/client';

export function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { profiles, activeProfile, setActiveProfile } = useProfiles();
  const { logout } = useAuth();
  const { data: catalogue } = useCatalog();
  
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isProfileHovered, setIsProfileHovered] = useState(false);
  const [isNotificationHovered, setIsNotificationHovered] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  
  const isLandingPage = location.pathname === '/';
  const isProfilePage = location.pathname === '/profile';
  const isLoginPage = location.pathname === '/login';
  const isSignupPage = location.pathname === '/signup';
  const hideNav = isLandingPage || isProfilePage || isLoginPage || isSignupPage;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearchClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isSearchExpanded) {
      if (searchQuery.trim()) {
        navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      } else {
        setIsSearchExpanded(false);
      }
    } else {
      setIsSearchExpanded(true);
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    if (e.target.value.trim()) {
      navigate(`/search?q=${encodeURIComponent(e.target.value)}`);
    } else {
      navigate('/browse');
    }
  };

  const handleSearchBlur = () => {
    if (!searchQuery.trim()) {
      setIsSearchExpanded(false);
    }
  };

  // Get newest shows for notifications
  const recentShows = catalogue 
    ? catalogue.sections
        .flatMap(s => s.shows)
        .filter(s => s.created_at) // Ensure they have created_at
        // Get unique shows (since same show can be in multiple sections)
        .filter((v, i, a) => a.findIndex(t => t.slug === v.slug) === i)
        .sort((a, b) => new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime())
        .slice(0, 3)
    : [];

  return (
    <nav 
      className={`fixed top-0 inset-x-0 z-50 h-16 md:h-20 transition-all duration-300 flex items-center px-[4%] md:px-14 ${
        hideNav ? 'bg-transparent' : (isScrolled ? 'bg-[#141414] shadow-lg' : 'bg-gradient-to-b from-black/80 via-black/40 to-transparent')
      }`}
    >
      <div className="flex items-center gap-8 md:gap-12 w-full">
        {/* Logo */}
        <Link to={hideNav ? "/" : "/browse"} className="flex items-center gap-2 text-xl md:text-3xl font-bold tracking-tight text-[#e50914] flex-shrink-0">
          <Film className="w-6 h-6 md:w-8 md:h-8" fill="currentColor" />
          <span>Peblo TV</span>
        </Link>

        {/* Desktop Nav Links */}
        {!hideNav && (
          <div className="hidden md:flex items-center gap-6">
            <Link to="/browse" className={`text-sm font-medium transition-colors ${location.pathname === '/browse' ? 'text-white' : 'text-[#A1A1AA] hover:text-white'}`}>{t('nav.home')}</Link>
            <Link to="/categories" className={`text-sm font-medium transition-colors ${location.pathname === '/categories' ? 'text-white' : 'text-[#A1A1AA] hover:text-white'}`}>{t('nav.browse')}</Link>
            <Link to="/my-list" className={`text-sm font-medium transition-colors ${location.pathname === '/my-list' ? 'text-white' : 'text-[#A1A1AA] hover:text-white'}`}>{t('nav.mylist')}</Link>
          </div>
        )}

        <div className="flex-grow" />

        {/* Right Nav */}
        <div className="flex items-center gap-4 md:gap-6">
          {isLandingPage ? (
            <Link to="/login" className="px-4 py-1.5 md:px-5 md:py-2 bg-[#e50914] text-white font-medium rounded-md hover:bg-[#f6121d] transition-colors text-sm md:text-base">
              {t('nav.signin')}
            </Link>
          ) : (isProfilePage || isLoginPage || isSignupPage) ? null : (
            <>
              {/* Expandable Search */}
              <div className="flex items-center">
                <form 
                  onSubmit={(e) => { e.preventDefault(); navigate(`/search?q=${encodeURIComponent(searchQuery)}`); }}
                  className={`flex items-center transition-all duration-300 ${
                    isSearchExpanded ? 'border border-white/80 bg-black/80 px-2 py-1 md:w-64' : 'w-6 md:w-8'
                  }`}
                >
                  <button type="button" onClick={handleSearchClick} className="text-white hover:text-[#e50914] transition-colors flex-shrink-0" aria-label="Search">
                    <Search className="w-5 h-5 md:w-6 md:h-6" />
                  </button>
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onBlur={handleSearchBlur}
                    placeholder="Titles, people, genres"
                    className={`bg-transparent text-white text-sm focus:outline-none transition-all duration-300 ${
                      isSearchExpanded ? 'w-full ml-2 opacity-100' : 'w-0 opacity-0'
                    }`}
                  />
                </form>
              </div>

              {/* Notification Bell */}
              <div 
                className="relative hidden sm:block"
                onMouseEnter={() => setIsNotificationHovered(true)}
                onMouseLeave={() => setIsNotificationHovered(false)}
              >
                <button className="text-white hover:text-white/80 transition-colors cursor-pointer pt-1">
                  <Bell className="w-5 h-5 md:w-6 md:h-6" />
                  {/* Notification badge */}
                  <span className="absolute top-1 right-0 w-2 h-2 bg-[#e50914] rounded-full border border-black"></span>
                </button>

                {/* Dropdown */}
                {isNotificationHovered && (
                  <div className="absolute right-0 top-full pt-4 w-[350px] animate-fade-in z-50">
                    <div className="bg-black/90 border border-[#333] rounded-sm shadow-2xl flex flex-col max-h-[400px] overflow-y-auto">
                      {recentShows.length > 0 ? (
                        recentShows.map((show) => {
                          const date = new Date(show.created_at!);
                          const now = new Date();
                          const diffTime = Math.abs(now.getTime() - date.getTime());
                          const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                          const timeString = diffDays === 0 ? "Today" : diffDays === 1 ? "1 day ago" : `${diffDays} days ago`;

                          return (
                            <Link 
                              key={show.slug}
                              to={`/show/${show.slug}`} 
                              className="p-4 flex gap-4 hover:bg-[#222] transition-colors cursor-pointer border-b border-[#333]"
                            >
                              <div className="w-24 h-14 bg-[#333] rounded flex-shrink-0 overflow-hidden">
                                <img 
                                  src={getImageUrl(show.artwork.hero || show.artwork.poster)} 
                                  alt={show.title} 
                                  className="w-full h-full object-cover" 
                                />
                              </div>
                              <div className="flex flex-col justify-center">
                                <span className="text-white text-sm font-medium">New Arrival</span>
                                <span className="text-[#A1A1AA] text-xs mt-1 truncate max-w-[180px]">{show.title}</span>
                                <span className="text-[#666] text-[10px] mt-1">{timeString}</span>
                              </div>
                            </Link>
                          );
                        })
                      ) : (
                        <div className="p-4 text-center text-[#A1A1AA] text-sm">
                          No recent notifications
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Avatar Dropdown */}
              <div 
                className="relative hidden sm:block"
                onMouseEnter={() => setIsProfileHovered(true)}
                onMouseLeave={() => setIsProfileHovered(false)}
              >
                <div className="flex items-center gap-2 cursor-pointer">
                  <div className="w-8 h-8 rounded overflow-hidden">
                    {activeProfile ? (
                      <img src={activeProfile.avatar} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-[#222228] flex items-center justify-center">
                        <User className="w-5 h-5 text-[#A1A1AA]" />
                      </div>
                    )}
                  </div>
                  <span className={`w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-white transition-transform ${isProfileHovered ? 'rotate-180' : ''}`} />
                </div>
                
                {/* Dropdown Menu */}
                {isProfileHovered && (
                  <div className="absolute right-0 top-full pt-4 w-48 animate-fade-in z-50">
                    <div className="bg-black/90 border border-[#333] rounded-sm py-2 shadow-2xl">
                      {profiles.filter(p => p.id !== activeProfile?.id).map((profile) => (
                        <button
                          key={profile.id}
                          onClick={() => setActiveProfile(profile)}
                          className="flex items-center gap-3 w-full px-4 py-2 hover:underline text-white text-sm"
                        >
                          <img src={profile.avatar} alt="" className="w-6 h-6 rounded" />
                          <span className="truncate">{profile.name}</span>
                        </button>
                      ))}
                      
                      <Link to="/profile" className="flex items-center gap-3 px-4 py-3 hover:underline text-white text-sm border-b border-[#333]">
                        <Pencil className="w-5 h-5 text-[#A1A1AA]" />
                        Manage Profiles
                      </Link>
                      
                      <div className="py-2 border-b border-[#333]">
                        <button onClick={() => navigate('/account')} className="w-full flex items-center gap-3 px-4 py-2 text-[#A1A1AA] hover:underline text-sm font-medium">
                          <User className="w-5 h-5" /> Account
                        </button>
                        <button onClick={() => navigate('/help')} className="w-full flex items-center gap-3 px-4 py-2 text-[#A1A1AA] hover:underline text-sm font-medium">
                          <HelpCircle className="w-5 h-5" /> Help Centre
                        </button>
                      </div>
                      
                      <button 
                        onClick={() => {
                          setActiveProfile(null);
                          logout();
                          navigate('/');
                        }}
                        className="w-full px-4 py-4 text-center hover:underline text-white text-sm font-medium"
                      >
                        Sign out of Netflix
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button className="md:hidden text-white" aria-label="Menu">
                <Menu className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export function MobileNavigation() {
  const location = useLocation();
  const { t } = useLanguage();
  const isLandingPage = location.pathname === '/';
  const isProfilePage = location.pathname === '/profile';
  const isLoginPage = location.pathname === '/login';
  const isSignupPage = location.pathname === '/signup';
  
  if (isLandingPage || isProfilePage || isLoginPage || isSignupPage) return null;
  
  const isActive = (path: string) => location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
  
  const navItems = [
    { icon: Home, label: t('nav.home'), path: '/browse' },
    { icon: Search, label: t('nav.search'), path: '/search' },
    { icon: Plus, label: t('nav.mylist'), path: '/my-list' },
    { icon: User, label: t('nav.profile'), path: '/profile' },
  ];

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 bg-[#121216]/95 backdrop-blur-md border-t border-white/10 z-50 pb-safe">
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${
                isActive(item.path) ? 'text-[#e50914]' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
