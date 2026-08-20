import { useState } from 'react';
import { getImageUrl } from '../../api/client';
import { Image as ImageIcon } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string | undefined | null;
  alt: string;
  type: 'banner' | 'poster' | 'thumbnail';
  className?: string;
}

export function ImageWithFallback({ src, alt, type, className = '' }: ImageWithFallbackProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const aspectRatioClass = 
    type === 'poster' ? 'aspect-[2/3]' : 'aspect-video';

  const fullSrc = src ? getImageUrl(src) : null;

  if (!fullSrc || hasError) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#18181D] flex items-center justify-center ${aspectRatioClass} ${className}`}>
        <ImageIcon className="w-8 h-8 text-[#A1A1AA] opacity-50" />
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden bg-[#18181D] ${aspectRatioClass} ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 animate-pulse bg-[#222228]" />
      )}
      <img
        src={fullSrc}
        alt={alt}
        loading="lazy"
        onLoad={() => setIsLoading(false)}
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover transition-opacity duration-300 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
      />
    </div>
  );
}
