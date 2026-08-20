import { Link } from 'react-router-dom';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export function Footer() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <footer className="bg-black pt-16 pb-24 md:pb-16 mt-8">
      <div className="max-w-[1000px] mx-auto px-[5%] md:px-0 text-[#737373] text-[13px]">
        
        {/* Contact Header */}
        <p className="mb-8 text-[15px]">
          {t('footer.questions')} <a href="tel:000-800-919-1743" className="hover:underline">000-800-919-1743</a>
        </p>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 mb-8">
          <Link to="/help" className="hover:underline">{t('footer.faq')}</Link>
          <Link to="/help" className="hover:underline">{t('footer.help')}</Link>
          <Link to="/profile" className="hover:underline">{t('footer.account')}</Link>
          <Link to="/about" className="hover:underline">{t('footer.media')}</Link>
          
          <Link to="/about" className="hover:underline">{t('footer.investor')}</Link>
          <Link to="/careers" className="hover:underline">{t('footer.jobs')}</Link>
          <Link to="/browse" className="hover:underline">{t('footer.ways')}</Link>
          <Link to="/terms" className="hover:underline">{t('footer.terms')}</Link>
          
          <Link to="/privacy" className="hover:underline">{t('footer.privacy')}</Link>
          <Link to="/privacy" className="hover:underline">{t('footer.cookies')}</Link>
          <Link to="/about" className="hover:underline">{t('footer.corporate')}</Link>
          <Link to="/contact" className="hover:underline">{t('footer.contact')}</Link>
          
          <Link to="/" className="hover:underline">{t('footer.speedtest')}</Link>
          <Link to="/terms" className="hover:underline">{t('footer.legal')}</Link>
          <Link to="/browse" className="hover:underline">{t('footer.onlyon')}</Link>
        </div>

        {/* Language Selector */}
        <div className="mb-6 relative inline-block">
          <div className="flex items-center gap-2 border border-[#737373] rounded px-3 py-1.5 bg-black text-white hover:ring-2 hover:ring-white transition-all cursor-pointer">
            <Globe className="w-4 h-4" />
            <select 
              className="bg-transparent text-sm text-white appearance-none pr-6 focus:outline-none cursor-pointer"
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'en' | 'hi')}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            </div>
          </div>
        </div>

        {/* Brand Text */}
        <p className="mb-4 text-[13px]">
          {t('footer.india')}
        </p>

        {/* Extra Info */}
        <p className="text-[11px]">
          {t('auth.recaptcha')} <a href="#" className="text-[#0071eb] hover:underline">{t('auth.learnmore')}</a>
        </p>

      </div>
    </footer>
  );
}
