export function LanguageBadge({ lang }: { lang: string }) {
  return (
    <span className="text-[10px] md:text-xs font-semibold text-white bg-white/10 px-1.5 py-0.5 rounded backdrop-blur-sm border border-white/10 uppercase tracking-wider">
      {lang}
    </span>
  );
}

export function LanguageSelector({ 
  languages, 
  selected, 
  onChange 
}: { 
  languages: string[]; 
  selected: string; 
  onChange: (lang: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-[#A1A1AA] mr-2">Audio:</span>
      {languages.map((lang) => (
        <button
          key={lang}
          onClick={() => onChange(lang)}
          className={`text-sm px-3 py-1 rounded-full border transition-all ${
            selected === lang 
              ? 'bg-white text-black border-white font-semibold' 
              : 'bg-transparent text-white border-white/30 hover:border-white/70'
          }`}
        >
          {lang === 'en' ? 'English' : lang === 'hi' ? 'Hindi' : lang.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
