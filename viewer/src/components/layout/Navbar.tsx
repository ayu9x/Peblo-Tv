import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Bell } from 'lucide-react';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 0);
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 h-[68px] transition-all duration-500 flex items-center px-[4%] md:px-14 ${
        scrolled ? 'bg-[#141414]' : 'bg-gradient-to-b from-black/80 via-black/40 to-transparent'
      }`}
    >
      <div className="flex items-center gap-10">
        <Link to="/" className="text-[#e50914] text-2xl md:text-3xl font-bold tracking-tight select-none">
          PEBLO TV
        </Link>
        
        <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
          <Link 
            to="/" 
            className={`transition-colors ${location.pathname === '/' ? 'text-white font-bold' : 'text-[#e5e5e5] hover:text-[#b3b3b3]'}`}
          >
            Home
          </Link>
          <Link 
            to="/search" 
            className={`transition-colors ${location.pathname === '/search' ? 'text-white font-bold' : 'text-[#e5e5e5] hover:text-[#b3b3b3]'}`}
          >
            Browse
          </Link>
        </nav>
      </div>

      <div className="flex items-center gap-6 ml-auto text-white">
        <Link to="/search" className="hover:text-gray-300 transition-colors">
          <Search className="w-6 h-6" />
        </Link>
        <button className="hidden md:block hover:text-gray-300 transition-colors">
          <Bell className="w-6 h-6" />
        </button>
        <div className="flex items-center gap-2 cursor-pointer">
          <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center overflow-hidden">
            <img src="https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png" alt="Profile" className="w-full h-full object-cover" />
          </div>
        </div>
      </div>
    </header>
  );
}
