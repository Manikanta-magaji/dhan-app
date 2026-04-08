import axios from 'axios';

const BASE_URL = process.env.REACT_APP_BACKEND_API_BASE_URL || '/api';

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth
export const login = (username, password) =>
  api.post('/auth/login', { username, password });

// Persons
export const getPersons = () => api.get('/persons');
export const getPerson = (id) => api.get(`/persons/${id}`);
export const createPerson = (data) => api.post('/persons', data);
export const updatePerson = (id, data) => api.put(`/persons/${id}`, data);
export const deletePerson = (id) => api.delete(`/persons/${id}`);

// Assets
export const getAssets = (params) => api.get('/assets', { params });
export const getAsset = (id) => api.get(`/assets/${id}`);
export const createAsset = (data) => api.post('/assets', data);
export const updateAsset = (id, data) => api.put(`/assets/${id}`, data);
export const deleteAsset = (id) => api.delete(`/assets/${id}`);
export const generateInterest = (id, data) =>
  api.post(`/assets/${id}/generate-interest`, data);

// Transactions
export const getTransactions = (params) => api.get('/transactions', { params });
export const createTransaction = (data) => api.post('/transactions', data);

// Holdings
export const getHoldings = (assetId) => api.get(`/assets/${assetId}/holdings`);

// Prices
export const createPrice = (data) => api.post('/prices', data);
export const importPrices = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/prices/import', form);
};
export const getLatestPrice = (symbol) => api.get(`/prices/${symbol}/latest`);

// Analytics
export const getNetWorth = () => api.get('/analytics/net-worth');
export const getAllocation = (params) => api.get('/analytics/allocation', { params });
export const getFYIncome = (fyYear) => api.get(`/analytics/income/${fyYear}`);
export const getFYIncomeBreakdown = (fyYear) =>
  api.get(`/analytics/income/${fyYear}/breakdown`);
export const getNetWorthHistory = (params) =>
  api.get('/analytics/net-worth/history', { params });
export const projectIncome = (data) => api.post('/analytics/income/projection', data);
