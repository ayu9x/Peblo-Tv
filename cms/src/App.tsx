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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Simple mock authentication
    if (email === 'admin@peblotv.com' && password === 'admin') {
      login('admin');
    } else if (email === 'editor@peblotv.com' && password === 'editor') {
      login('editor');
    } else {
      setError('Invalid email or password. Use admin@peblotv.com:admin or editor@peblotv.com:editor');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-lg border-muted">
        <CardHeader className="text-center pb-6">
          <CardTitle className="text-3xl font-bold tracking-tight">Peblo CMS</CardTitle>
          <CardDescription>Enter your credentials to manage content.</CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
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
            <div className="text-xs text-muted-foreground pt-2 space-y-1">
              <p><strong>Admin Demo:</strong> admin@peblotv.com / admin</p>
              <p><strong>Editor Demo:</strong> editor@peblotv.com / editor</p>
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full">Sign In</Button>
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
