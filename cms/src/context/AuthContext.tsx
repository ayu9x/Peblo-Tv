import { createContext, useContext, useState, type ReactNode } from 'react';
import { setAuthToken } from '../api/client';

type Role = 'editor' | 'admin' | null;

interface AuthContextType {
  role: Role;
  token: string | null;
  login: (role: 'editor' | 'admin') => void;
  logout: () => void;
  isAdmin: boolean;
  isEditor: boolean;
}

const AuthContext = createContext<AuthContextType>({
  role: null,
  token: null,
  login: () => {},
  logout: () => {},
  isAdmin: false,
  isEditor: false,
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
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
