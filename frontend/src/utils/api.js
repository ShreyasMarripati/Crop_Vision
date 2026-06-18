import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('agri_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Auth ──────────────────────────────────────────────────────
export const registerFarmer = (data) => API.post('/farmers/register', data);
export const loginFarmer    = (data) => API.post('/farmers/login', data);
export const getMe          = ()     => API.get('/farmers/me');
export const updateMe       = (data) => API.put('/farmers/me', data);

// ── Data (states, districts, weather) ─────────────────────────
export const getStates      = ()          => API.get('/data/states');
export const getDistricts   = (state)     => API.get(`/data/districts?state=${encodeURIComponent(state)}`);
export const getWeather     = (city)      => API.get(`/data/weather?city=${encodeURIComponent(city)}`);

// ── Prediction ─────────────────────────────────────────────────
export const getPrediction  = (data)      => API.post('/predict', data);
export const getHistory     = ()          => API.get('/predict/history');
export const getPredById    = (id)        => API.get(`/predict/${id}`);

export default API;
