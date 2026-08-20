import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

type Language = 'en' | 'hi';

interface Translations {
  [key: string]: {
    en: string;
    hi: string;
  };
}

const translations: Translations = {
  // Navigation
  'nav.home': { en: 'Home', hi: 'होम' },
  'nav.browse': { en: 'Browse', hi: 'ब्राउज़' },
  'nav.mylist': { en: 'My List', hi: 'मेरी सूची' },
  'nav.signin': { en: 'Sign In', hi: 'साइन इन करें' },
  'nav.search': { en: 'Search', hi: 'खोजें' },
  'nav.profile': { en: 'Profile', hi: 'प्रोफ़ाइल' },

  // Buttons
  'btn.play': { en: 'Play Episode 1', hi: 'एपिसोड 1 चलाएं' },
  'btn.mylist': { en: 'My List', hi: 'मेरी सूची' },
  'btn.added': { en: 'Added', hi: 'जोड़ा गया' },
  'btn.signout': { en: 'Sign Out of Peblo TV', hi: 'Peblo TV से साइन आउट करें' },
  'btn.getstarted': { en: 'Get Started', hi: 'शुरू करें' },
  'btn.signup': { en: 'Sign Up Now', hi: 'अभी साइन अप करें' },

  // Auth / Landing
  'auth.signin': { en: 'Sign In', hi: 'साइन इन करें' },
  'auth.signup': { en: 'Sign Up', hi: 'साइन अप करें' },
  'auth.email': { en: 'Email address', hi: 'ईमेल पता' },
  'auth.password': { en: 'Password', hi: 'पासवर्ड' },
  'auth.confirmPassword': { en: 'Confirm password', hi: 'पासवर्ड की पुष्टि करें' },
  'auth.createPassword': { en: 'Create password', hi: 'पासवर्ड बनाएं' },
  'auth.remember': { en: 'Remember me', hi: 'मुझे याद रखें' },
  'auth.needhelp': { en: 'Need help?', hi: 'मदद चाहिए?' },
  'auth.newto': { en: 'New to Peblo TV?', hi: 'Peblo TV पर नए हैं?' },
  'auth.already': { en: 'Already have an account?', hi: 'क्या आपके पास पहले से खाता है?' },
  'auth.recaptcha': { en: "This page is protected by Google reCAPTCHA to ensure you're not a bot.", hi: "यह पृष्ठ Google reCAPTCHA द्वारा सुरक्षित है ताकि यह सुनिश्चित हो सके कि आप बॉट नहीं हैं।" },
  'auth.learnmore': { en: 'Learn more.', hi: 'और जानें।' },
  
  // Landing Page Text
  'landing.title': { en: 'Unlimited movies, TV shows and more', hi: 'असीमित फिल्में, टीवी शो और बहुत कुछ' },
  'landing.subtitle': { en: 'Watch anywhere. Cancel anytime.', hi: 'कहीं भी देखें। कभी भी रद्द करें।' },
  'landing.cta': { en: 'Ready to watch? Enter your email to create or restart your membership.', hi: 'देखने के लिए तैयार हैं? अपनी सदस्यता बनाने या फिर से शुरू करने के लिए अपना ईमेल दर्ज करें।' },

  // Footer
  'footer.questions': { en: 'Questions? Call', hi: 'सवाल? कॉल करें' },
  'footer.faq': { en: 'FAQ', hi: 'अक्सर पूछे जाने वाले सवाल' },
  'footer.help': { en: 'Help Centre', hi: 'सहायता केंद्र' },
  'footer.account': { en: 'Account', hi: 'खाता' },
  'footer.media': { en: 'Media Centre', hi: 'मीडिया केंद्र' },
  'footer.investor': { en: 'Investor Relations', hi: 'निवेशक संबंध' },
  'footer.jobs': { en: 'Jobs', hi: 'नौकरियां' },
  'footer.ways': { en: 'Ways to Watch', hi: 'देखने के तरीके' },
  'footer.terms': { en: 'Terms of Use', hi: 'उपयोग की शर्तें' },
  'footer.privacy': { en: 'Privacy', hi: 'गोपनीयता' },
  'footer.cookies': { en: 'Cookie Preferences', hi: 'कुकी प्राथमिकताएं' },
  'footer.corporate': { en: 'Corporate Information', hi: 'कॉर्पोरेट जानकारी' },
  'footer.contact': { en: 'Contact Us', hi: 'हमसे संपर्क करें' },
  'footer.speedtest': { en: 'Speed Test', hi: 'स्पीड टेस्ट' },
  'footer.legal': { en: 'Legal Notices', hi: 'कानूनी नोटिस' },
  'footer.onlyon': { en: 'Only on Peblo TV', hi: 'केवल Peblo TV पर' },
  'footer.india': { en: 'Peblo TV India', hi: 'Peblo TV भारत' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('peblotv_lang');
    return (saved === 'hi') ? 'hi' : 'en';
  });

  const setLanguage = (lang: Language) => {
    localStorage.setItem('peblotv_lang', lang);
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    const translation = translations[key];
    if (!translation) return key;
    return translation[language];
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
