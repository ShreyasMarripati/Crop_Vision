import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LangProvider } from './hooks/useLang';
import Navbar from './components/Navbar';
import LandingPage  from './pages/LandingPage';
import AuthPage     from './pages/AuthPage';
import PredictPage  from './pages/PredictPage';
import ResultPage   from './pages/ResultPage';
import HistoryPage  from './pages/HistoryPage';

function PrivateRoute({ children }) {
  const { farmer, loading } = useAuth();
  if (loading) return <div style={styles.center}>Loading...</div>;
  return farmer ? children : <Navigate to="/auth" replace />;
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/"        element={<LandingPage />} />
        <Route path="/auth"    element={<AuthPage />} />
        <Route path="/predict" element={<PrivateRoute><PredictPage /></PrivateRoute>} />
        <Route path="/result"  element={<PrivateRoute><ResultPage /></PrivateRoute>} />
        <Route path="/history" element={<PrivateRoute><HistoryPage /></PrivateRoute>} />
        <Route path="*"        element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <LangProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </LangProvider>
  );
}

const styles = {
  center: { display:'flex', justifyContent:'center', alignItems:'center', height:'100vh', fontSize:18, color:'#166534' },
};
