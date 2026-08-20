import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../context/LanguageContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { t } = useLanguage();
  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }

    // Dummy authentication: accept any credentials
    login();
    navigate('/browse');
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-black overflow-hidden">
      {/* Cinematic Background Layer */}
      <div 
        className="absolute inset-0 z-0 opacity-40 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?q=80&w=2069&auto=format&fit=crop)' }}
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-t from-black via-black/60 to-black/80" />

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-[450px] px-[5%] sm:px-0 mt-16 sm:mt-0">
        <div className="bg-black/80 sm:bg-black/70 p-10 sm:p-16 rounded-lg backdrop-blur-sm border border-white/5 shadow-2xl">
          <h1 className="text-3xl font-bold text-white mb-8 tracking-tight">{t('auth.signin')}</h1>
          
          {error && (
            <div className="bg-[#e87c03] text-white text-sm p-4 rounded mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.email')}
                className="w-full bg-[#333333] text-white px-5 py-4 rounded-md focus:outline-none focus:ring-2 focus:ring-white focus:bg-[#454545] transition-all placeholder:text-[#8c8c8c]"
              />
            </div>
            <div>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.password')}
                className="w-full bg-[#333333] text-white px-5 py-4 rounded-md focus:outline-none focus:ring-2 focus:ring-white focus:bg-[#454545] transition-all placeholder:text-[#8c8c8c]"
              />
            </div>
            
            <button 
              type="submit"
              className="w-full bg-[#e50914] text-white font-bold py-4 rounded-md hover:bg-[#f6121d] transition-colors mt-6"
            >
              {t('auth.signin')}
            </button>
          </form>

          <div className="flex items-center justify-between mt-4 text-[#b3b3b3] text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 rounded bg-[#333333] border-none accent-[#b3b3b3]" defaultChecked />
              {t('auth.remember')}
            </label>
            <a href="#" className="hover:underline">{t('auth.needhelp')}</a>
          </div>

          <div className="mt-16 text-[#737373] text-sm space-y-4">
            <p>
              {t('auth.newto')} <Link to="/signup" className="text-white hover:underline">{t('btn.signup')}</Link>.
            </p>
            <p className="text-[13px]">
              {t('auth.recaptcha')} <a href="#" className="text-blue-500 hover:underline">{t('auth.learnmore')}</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
