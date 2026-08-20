import { X, Play, Pause, Maximize, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface VideoPlayerProps {
  title: string;
  episodeName?: string;
  onClose: () => void;
}

export function VideoPlayer({ title, episodeName, onClose }: VideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Hide scroll on body when modal is open
    document.body.style.overflow = 'hidden';
    
    // Escape key to close
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isPlaying) {
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            setIsPlaying(false);
            return 100;
          }
          return prev + 0.5; // slow progress simulation
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col animate-in fade-in duration-300">
      {/* Header Controls */}
      <div className="absolute top-0 inset-x-0 p-6 flex justify-between items-start z-10">
        <button 
          onClick={onClose}
          className="flex items-center justify-center w-12 h-12 rounded-full bg-black/40 hover:bg-black/80 text-white transition-colors border border-white/10"
        >
          <X className="w-8 h-8" />
        </button>
        <div className="text-right pr-16 md:pr-0">
          <h2 className="text-xl md:text-3xl font-bold text-white tracking-tight">{title}</h2>
          {episodeName && (
            <p className="text-lg md:text-xl text-[#A1A1AA] font-medium">{episodeName}</p>
          )}
        </div>
      </div>

      {/* Mock Video Area (Pure Black) */}
      <div className="flex-grow flex items-center justify-center relative bg-black">
        {/* No images, no gifs, no animations. Pure black screen as requested. */}
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-0 inset-x-0 p-6 md:p-10 bg-gradient-to-t from-black to-transparent">
        <div className="flex items-center gap-4 mb-4">
          <span className="text-xs text-white/70 font-mono">
            {Math.floor((progress * 24) / 60)}:{(Math.floor(progress * 24) % 60).toString().padStart(2, '0')}
          </span>
          <div className="flex-grow h-1.5 bg-white/20 rounded-full overflow-hidden cursor-pointer">
            <div 
              className="h-full bg-[#e50914] transition-all duration-1000 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-white/70 font-mono">24:00</span>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setIsPlaying(!isPlaying)}
              className="text-white hover:text-[#e50914] transition-colors"
            >
              {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current" />}
            </button>
            <button className="text-white hover:text-white/80 transition-colors">
              <Volume2 className="w-7 h-7" />
            </button>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-white font-medium truncate max-w-[200px] md:max-w-md hidden sm:block">
              {episodeName || title}
            </div>
            <button className="text-white hover:text-white/80 transition-colors">
              <Maximize className="w-7 h-7" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
