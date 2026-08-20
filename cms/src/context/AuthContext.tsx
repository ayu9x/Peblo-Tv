import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { setAuthToken } from '../api/client';

type Role = 'editor' | 'admin' | null;

interface AuthContextType {
  role: Role;
  token: string | null;
  login: (role: 'editor' | 'admin') => void;
  logout: () => void;
  isAdmin: boolean;
  isEditor: boolean;
  displayName: string;
  setDisplayName: (name: string) => void;
}

const AuthContext = createContext<AuthContextType>({
  role: null,
  token: null,
  login: () => {},
  logout: () => {},
  isAdmin: false,
  isEditor: false,
  displayName: '',
  setDisplayName: () => {},
});

const TOKENS = {
  editor: import.meta.env.VITE_EDITOR_TOKEN || 'editor-dev-token',
  admin: import.meta.env.VITE_ADMIN_TOKEN || 'admin-dev-token',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<'editor' | 'admin' | null>(() => {
    const saved = localStorage.getItem('cms_role');
    if (saved === 'editor' || saved === 'admin') {
      setAuthToken(TOKENS[saved]);
      return saved;
    }
    return null;
  });

  const [displayName, setDisplayNameState] = useState<string>('');

  useEffect(() => {
    if (role) {
      const savedName = localStorage.getItem(`cms_display_name_${role}`);
      if (savedName) {
        setDisplayNameState(savedName);
      } else {
        const defaultName = role === 'admin' ? 'Admin User' : 'Editor User';
        setDisplayNameState(defaultName);
        localStorage.setItem(`cms_display_name_${role}`, defaultName);
      }
    } else {
      setDisplayNameState('');
    }
  }, [role]);

  const setDisplayName = (name: string) => {
    setDisplayNameState(name);
    if (role) {
      localStorage.setItem(`cms_display_name_${role}`, name);
    }
  };

  const login = (newRole: 'editor' | 'admin') => {
    setRole(newRole);
    setAuthToken(TOKENS[newRole]);
    localStorage.setItem('cms_role', newRole);
  };

  const logout = () => {
    setRole(null);
    setAuthToken('');
    localStorage.removeItem('cms_role');
  };

  return (
    <AuthContext.Provider
      value={{
        role,
        token: role ? TOKENS[role] : null,
        login,
        logout,
        isAdmin: role === 'admin',
        isEditor: role === 'editor' || role === 'admin',
        displayName: displayName || (role === 'admin' ? 'Admin User' : 'Editor User'),
        setDisplayName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
