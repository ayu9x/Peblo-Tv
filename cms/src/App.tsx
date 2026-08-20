import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';

import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from './components/ui/card';

// Placeholder imports for pages
import Dashboard from './pages/Dashboard';
import ShowList from './pages/ShowList';
import ShowEdit from './pages/ShowEdit';
import EpisodeList from './pages/EpisodeList';
import MediaLibrary from './pages/MediaLibrary';
import ValidationCenter from './pages/ValidationCenter';
import PublishPage from './pages/PublishPage';
import PublishHistoryPage from './pages/PublishHistoryPage';
import SettingsPage from './pages/SettingsPage';
import AuditLogPage from './pages/AuditLogPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10000,
    },
  },
});

function LoginScreen() {
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Helper to get users from localStorage
  const getUsers = () => {
    const saved = localStorage.getItem('cms_users');
    if (saved) return JSON.parse(saved);
    
    // Default users
    const adminPwd = localStorage.getItem('admin_pwd') || 'admin';
    const editorPwd = localStorage.getItem('editor_pwd') || 'editor';
    return [
      { email: 'admin@peblotv.com', password: adminPwd, role: 'admin' },
      { email: 'editor@peblotv.com', password: editorPwd, role: 'editor' }
    ];
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const users = getUsers();
    const user = users.find((u: any) => u.email === email && u.password === password);
    
    if (user) {
      login(user.role);
    } else {
      setError(`Invalid email or password. Hint: Default Admin is 'admin@peblotv.com' / 'admin'.`);
    }
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const users = getUsers();
    if (users.some((u: any) => u.email === email)) {
      setError("An account with this email already exists.");
      return;
    }

    if (password.length < 4) {
      setError("Password must be at least 4 characters long.");
      return;
    }

    // New signups default to Editor role
    const newUser = { email, password, role: 'editor' };
    users.push(newUser);
    localStorage.setItem('cms_users', JSON.stringify(users));
    
    // Log them in immediately
    login('editor');
  };

  const handleForgotPassword = () => {
    if (!email) {
      setError("Please enter your email address first to reset password.");
      return;
    }
    
    const users = getUsers();
    const userIndex = users.findIndex((u: any) => u.email === email);

    if (userIndex === -1) {
      setError("Unknown email address.");
      return;
    }
    
    const user = users[userIndex];
    if (user.role === 'editor') {
      alert("Password reset requires Admin approval. Please contact your administrator to change your password.");
    } else if (user.role === 'admin') {
      const newPwd = prompt("Admin Recovery: Enter your new Admin password:");
      if (newPwd && newPwd.trim() !== '') {
        users[userIndex].password = newPwd;
        localStorage.setItem('cms_users', JSON.stringify(users));
        localStorage.setItem('admin_pwd', newPwd); // For backward compatibility
        alert("Admin password reset successfully! You can now log in.");
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-lg border-muted">
        <CardHeader className="text-center pb-6">
          <CardTitle className="text-3xl font-bold tracking-tight">Peblo CMS</CardTitle>
          <CardDescription>
            {isLogin ? "Enter your credentials to manage content." : "Create a new Editor account."}
          </CardDescription>
        </CardHeader>
        <form onSubmit={isLogin ? handleLogin : handleSignup}>
          <CardContent className="space-y-4">
            {error && (
              <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md border border-destructive/20">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="admin@peblotv.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {isLogin && (
                  <Button type="button" variant="link" className="px-0 h-auto text-xs text-muted-foreground" onClick={handleForgotPassword}>
                    Forgot Password?
                  </Button>
                )}
              </div>
              <Input 
                id="password" 
                type="password" 
                placeholder="••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
            </div>
            {isLogin && (
              <div className="text-xs text-muted-foreground pt-2 space-y-1">
                <p><strong>Admin Demo:</strong> admin@peblotv.com / admin</p>
                <p><strong>Editor Demo:</strong> editor@peblotv.com / editor</p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full">
              {isLogin ? 'Sign In' : 'Sign Up as Editor'}
            </Button>
            <Button 
              type="button" 
              variant="ghost" 
              className="text-xs text-muted-foreground hover:text-foreground"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

function AppRoutes() {
  const { role } = useAuth();

  if (!role) {
    return <LoginScreen />;
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/shows" element={<ShowList />} />
        <Route path="/shows/:id" element={<ShowEdit />} />
        <Route path="/episodes" element={<EpisodeList />} />
        <Route path="/media" element={<MediaLibrary />} />
        <Route path="/validation" element={<ValidationCenter />} />
        <Route path="/publish" element={<PublishPage />} />
        <Route path="/publish/history" element={<PublishHistoryPage />} />
        <Route path="/audit-logs" element={<AuditLogPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
