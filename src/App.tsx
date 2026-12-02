// src/App.tsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Palette } from 'lucide-react';

import LandingPage from './pages/LandingPage';
import CanvasPage from './pages/CanvasPage';
import AuthPage from './pages/AuthPage';
import StudioDashboard from './pages/StudioDashboard';

import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';

// ─── Protected Route ──────────────────────────────────────────────────────────
// Redirects unauthenticated users to /auth

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) return null; // Loading screen handles this at the top level
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

// ─── Loading Screen ───────────────────────────────────────────────────────────

const LoadingScreen = () => (
  <div className="min-h-screen bg-[#FDFCF9] dark:bg-[#0a0a0a] flex flex-col items-center justify-center gap-6">
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
      className="w-16 h-16 bg-amber-600 rounded-[40%_60%_70%_30%/40%_50%_60%_50%] shadow-lg shadow-amber-600/30 flex items-center justify-center"
    >
      <Palette size={28} className="text-white" />
    </motion.div>
    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.3 }}
      className="text-zinc-400 font-medium text-sm tracking-wide italic"
    >
      VibeRoss is preparing your studio...
    </motion.p>
  </div>
);

// ─── App Shell ────────────────────────────────────────────────────────────────

const AppRoutes = () => {
  const { loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<AuthPage />} />

      {/* Protected */}
      <Route
        path="/studio"
        element={
          <ProtectedRoute>
            <StudioDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/canvas"
        element={
          <ProtectedRoute>
            <CanvasPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/canvas/:id"
        element={
          <ProtectedRoute>
            <CanvasPage />
          </ProtectedRoute>
        }
      />

      {/* Legacy redirect */}
      <Route path="/dashboard" element={<Navigate to="/studio" replace />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
