import { AlertCircle, Film } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  message?: string;
  action?: React.ReactNode;
}

export function EmptyState({ 
  title = "Peblo TV is getting ready", 
  message = "There isn't any content available yet. Please check back soon.",
  action
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center min-h-[50vh]">
      <div className="bg-[#18181D] p-6 rounded-full mb-6">
        <Film className="w-12 h-12 text-[#54b9c5]" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
      <p className="text-[#A1A1AA] max-w-md mb-8">{message}</p>
      {action}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ 
  title = "Something went wrong", 
  message = "We couldn't load Peblo TV right now. Please check your connection and try again.",
  onRetry
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center min-h-[50vh]">
      <div className="bg-[#e50914]/10 p-6 rounded-full mb-6">
        <AlertCircle className="w-12 h-12 text-[#e50914]" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
      <p className="text-[#A1A1AA] max-w-md mb-8">{message}</p>
      {onRetry && (
        <button 
          onClick={onRetry}
          className="bg-white text-black px-6 py-2 rounded-md font-semibold hover:bg-white/90 transition-colors"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
