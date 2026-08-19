import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import HomePage from './pages/HomePage';
import ShowDetailPage from './pages/ShowDetailPage';
import SearchPage from './pages/SearchPage';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import './index.css';
// import './App.css'; // Removed legacy CSS

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 0,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return null;
}

function AppShell() {
  return (
    <div className="min-h-screen flex flex-col bg-[#141414] text-white">
      <ScrollToTop />
      <Navbar />
      
      <main className="flex-grow pt-0 relative z-10">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/show/:slug" element={<ShowDetailPage />} />
          <Route path="/search" element={<SearchPage />} />
        </Routes>
      </main>
      
      <Footer />
    </div>
  );
}

export default App;
