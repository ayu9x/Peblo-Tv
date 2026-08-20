import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

export interface Profile {
  id: string;
  name: string;
  avatar: string;
}

export const AVATARS = [
  'https://occ-0-2794-2219.1.nflxso.net/dnm/api/v6/vN7bi_My87NPKvsBoib006Llxzg/AAAABXz4LM-3OCiF7A-xIQmeaia9TDsdMglGTCBmwX82o541e2HqO8R1k5zB7l217WwGqKjI3P8hO7O3f4R7R0k18R0.png?r=326',
  'https://occ-0-2794-2219.1.nflxso.net/dnm/api/v6/vN7bi_My87NPKvsBoib006Llxzg/AAAABfjwXqIYd3kCEU6VWVDcGQCAjdZIjJUlsEKe0X-2Kof68X2o7mOq1JpX8r6Qh8bZq90R1r9X1Y8.png?r=a4b',
  'https://occ-0-2794-2219.1.nflxso.net/dnm/api/v6/vN7bi_My87NPKvsBoib006Llxzg/AAAABeuKsAWB5X6M8R2L9R6G8w4TfCg5Z1n2R7W6Q7X4.png?r=123',
  'https://occ-0-2794-2219.1.nflxso.net/dnm/api/v6/vN7bi_My87NPKvsBoib006Llxzg/AAAABf4B1A0w-26R3EhyoG4g86BwXy5H_X5T8_c0y4K0Q280Qj5oX0c0tM9xR-1E9i1X6y8V.png?r=9b1',
  'https://occ-0-2794-2219.1.nflxso.net/dnm/api/v6/vN7bi_My87NPKvsBoib006Llxzg/AAAABb-M_0M4_k9W5z1E_W9h2V5N_a8Q6N8K6y3L7T7T9w2S8N8Z6r_7m4N3Q0R1v0D3u7H9.png?r=c59',
  'https://occ-0-2794-2219.1.nflxso.net/dnm/api/v6/vN7bi_My87NPKvsBoib006Llxzg/AAAABYwY_m5v5C4R_7A2S1V2d9X_4c1L_M5x5T_3E9T2z8Q6H_2R9N5P_9N5J0N_2E3Y8V_1.png?r=d2a',
  'https://occ-0-2794-2219.1.nflxso.net/dnm/api/v6/vN7bi_My87NPKvsBoib006Llxzg/AAAABX5R5W8y_9X6Z_2T1H9d5V_4c1L_M5x5T_3E9T2z8Q6H_2R9N5P_9N5J0N_2E3Y8V_1.png?r=c13',
  'https://occ-0-2794-2219.1.nflxso.net/dnm/api/v6/vN7bi_My87NPKvsBoib006Llxzg/AAAABc1V_5X_8M5Z_4X2H9T5V_9c1L_M5x5T_3E9T2z8Q6H_2R9N5P_9N5J0N_2E3Y8V_1.png?r=b9b'
];

const DEFAULT_PROFILES: Profile[] = [
  { id: '1', name: 'Family', avatar: AVATARS[0] },
  { id: '2', name: 'Kids', avatar: AVATARS[1] },
];

interface ProfileContextType {
  profiles: Profile[];
  activeProfile: Profile | null;
  isLoaded: boolean;
  setActiveProfile: (profile: Profile | null) => void;
  addProfile: (name: string, avatar: string) => void;
  updateProfile: (id: string, name: string, avatar: string) => void;
  deleteProfile: (id: string) => void;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfile, setActiveProfileState] = useState<Profile | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Load profiles
    let loadedProfiles = DEFAULT_PROFILES;
    const storedProfiles = localStorage.getItem('peblotv_profiles');
    if (storedProfiles) {
      try {
        loadedProfiles = JSON.parse(storedProfiles);
      } catch (e) {
        // use defaults
      }
    } else {
      localStorage.setItem('peblotv_profiles', JSON.stringify(DEFAULT_PROFILES));
    }
    setProfiles(loadedProfiles);

    // Load active profile
    const storedActive = localStorage.getItem('peblotv_active_profile');
    if (storedActive) {
      const parsed = JSON.parse(storedActive);
      const exists = loadedProfiles.find(p => p.id === parsed.id);
      if (exists) {
        setActiveProfileState(exists);
      }
    }

    setIsLoaded(true);
  }, []);

  const saveProfiles = (newProfiles: Profile[]) => {
    setProfiles(newProfiles);
    localStorage.setItem('peblotv_profiles', JSON.stringify(newProfiles));
  };

  const setActiveProfile = (profile: Profile | null) => {
    setActiveProfileState(profile);
    if (profile) {
      localStorage.setItem('peblotv_active_profile', JSON.stringify(profile));
    } else {
      localStorage.removeItem('peblotv_active_profile');
    }
  };

  const addProfile = (name: string, avatar: string) => {
    const newProfile = {
      id: Date.now().toString(),
      name,
      avatar,
    };
    saveProfiles([...profiles, newProfile]);
  };

  const updateProfile = (id: string, name: string, avatar: string) => {
    saveProfiles(
      profiles.map((p) => (p.id === id ? { ...p, name, avatar } : p))
    );
    if (activeProfile?.id === id) {
      setActiveProfile({ id, name, avatar });
    }
  };

  const deleteProfile = (id: string) => {
    saveProfiles(profiles.filter((p) => p.id !== id));
    if (activeProfile?.id === id) {
      setActiveProfile(null);
    }
  };

  return (
    <ProfileContext.Provider value={{
      profiles,
      activeProfile,
      isLoaded,
      setActiveProfile,
      addProfile,
      updateProfile,
      deleteProfile
    }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfiles() {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfiles must be used within a ProfileProvider');
  }
  return context;
}
