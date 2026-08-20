import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LandingPage from './pages/LandingPage';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import ShowDetailPage from './pages/ShowDetailPage';
import ProfilePage from './pages/ProfilePage';
import CategoriesPage from './pages/CategoriesPage';
import MyListPage from './pages/MyListPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import StaticPage, { staticContent } from './pages/StaticPage';
import { Navbar, MobileNavigation } from './components/layout/Navigation';
import { Footer } from './components/layout/Footer';
import { AuthProvider } from './hooks/useAuth';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LanguageProvider } from './context/LanguageContext';
import { ProfileProvider } from './context/ProfileContext';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <ProfileProvider>
            <Router>
              <div className="flex flex-col min-h-screen pb-16 md:pb-0">
            <Navbar />
            <main className="flex-grow">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                
                {/* Protected Routes */}
                <Route path="/browse" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
                <Route path="/search" element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
                <Route path="/categories" element={<ProtectedRoute><CategoriesPage /></ProtectedRoute>} />
                <Route path="/my-list" element={<ProtectedRoute><MyListPage /></ProtectedRoute>} />
                <Route path="/show/:slug" element={<ProtectedRoute><ShowDetailPage /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="/about" element={<StaticPage {...staticContent.about} />} />
                <Route path="/careers" element={<StaticPage {...staticContent.careers} />} />
                <Route path="/contact" element={<StaticPage {...staticContent.contact} />} />
                <Route path="/help" element={<StaticPage {...staticContent.help} />} />
                <Route path="/terms" element={<StaticPage {...staticContent.terms} />} />
                <Route path="/privacy" element={<StaticPage {...staticContent.privacy} />} />
              </Routes>
            </main>
            <Footer />
            <MobileNavigation />
          </div>
        </Router>
        </ProfileProvider>
      </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
