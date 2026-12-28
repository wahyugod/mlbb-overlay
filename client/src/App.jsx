import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import api from './services/api';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Overlay from './pages/Overlay';
import LoadingState from './components/LoadingState';

function AppRoutes() {
  const location = useLocation();
  const isOverlayRoute = location.pathname.startsWith('/overlay/');

  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    // Overlay route must remain completely independent of dashboard auth
    if (isOverlayRoute) {
      return;
    }

    let active = true;
    async function checkAuth() {
      try {
        const res = await api.getAuthStatus();
        if (active) {
          setAuthenticated(Boolean(res?.data?.authenticated));
        }
      } catch {
        if (active) {
          setAuthenticated(false);
        }
      } finally {
        if (active) {
          setAuthChecked(true);
        }
      }
    }

    checkAuth();
    return () => {
      active = false;
    };
  }, [isOverlayRoute]);

  if (isOverlayRoute) {
    return (
      <Routes>
        <Route path="/overlay/:slug" element={<Overlay />} />
      </Routes>
    );
  }

  if (!authChecked) {
    return (
      <div className="app-shell flex items-center justify-center">
        <LoadingState message="Checking session..." />
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          authenticated ? (
            <Navigate to="/" replace />
          ) : (
            <Login onAuthSuccess={() => setAuthenticated(true)} />
          )
        }
      />
      <Route
        path="/"
        element={
          authenticated ? (
            <Dashboard onLogout={() => setAuthenticated(false)} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="/overlay/:slug" element={<Overlay />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
