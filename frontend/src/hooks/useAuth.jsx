import { createContext, useContext, useState, useEffect } from 'react';
import { getMe } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [farmer, setFarmer]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('agri_token');
    if (!token) { setLoading(false); return; }
    getMe()
      .then(r => setFarmer(r.data.farmer))
      .catch(() => localStorage.removeItem('agri_token'))
      .finally(() => setLoading(false));
  }, []);

  const login = (token, farmerData) => {
    localStorage.setItem('agri_token', token);
    setFarmer(farmerData);
  };

  const logout = () => {
    localStorage.removeItem('agri_token');
    setFarmer(null);
  };

  return (
    <AuthContext.Provider value={{ farmer, setFarmer, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
