import { useState, useEffect } from 'react';
import { useProfiles } from '../context/ProfileContext';

export function useMyList() {
  const { activeProfile } = useProfiles();
  const [savedShows, setSavedShows] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const getStorageKey = () => `peblotv_mylist_${activeProfile?.id || 'default'}`;

  useEffect(() => {
    if (!activeProfile) return;
    
    const stored = localStorage.getItem(getStorageKey());
    if (stored) {
      try {
        setSavedShows(JSON.parse(stored));
      } catch (e) {
        setSavedShows([]);
      }
    } else {
      setSavedShows([]);
    }
    setIsLoaded(true);
  }, [activeProfile]);

  const toggleShow = (showId: string) => {
    if (!activeProfile) return;
    setSavedShows(prev => {
      const isSaved = prev.includes(showId);
      const updated = isSaved 
        ? prev.filter(id => id !== showId) 
        : [...prev, showId];
      
      localStorage.setItem(getStorageKey(), JSON.stringify(updated));
      return updated;
    });
  };

  const isSaved = (showId: string) => savedShows.includes(showId);

  return {
    savedShows,
    isLoaded,
    toggleShow,
    isSaved
  };
}
