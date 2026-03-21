import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_BACKEND_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Persons API
export const personsApi = {
  getAll: () => api.get('/persons'),
  getById: (id) => api.get(`/persons/${id}`),
  create: (data) => api.post('/persons', data),
  update: (id, data) => api.put(`/persons/${id}`, data),
  delete: (id) => api.delete(`/persons/${id}`),
};

// Assets API
export const assetsApi = {
  getAll: (params) => api.get('/assets', { params }),
  getById: (id) => api.get(`/assets/${id}`),
  create: (data) => api.post('/assets', data),
  update: (id, data) => api.put(`/assets/${id}`, data),
  delete: (id) => api.delete(`/assets/${id}`),
};

// Transactions API
export const transactionsApi = {
  getAll: (params) => api.get('/transactions', { params }),
  getById: (id) => api.get(`/transactions/${id}`),
  create: (data) => api.post('/transactions', data),
  update: (id, data) => api.put(`/transactions/${id}`, data),
  delete: (id) => api.delete(`/transactions/${id}`),
};

// Analytics API
export const analyticsApi = {
  getNetWorth: () => api.get('/analytics/net-worth'),
  getIncome: (year) => api.get(`/analytics/income/${year}`),
  getAllocation: () => api.get('/analytics/allocation'),
  getBalances: () => api.get('/analytics/balances'),
};

// Interest Calculation API
export const interestApi = {
  calculate: (assetId, data) => api.post(`/interest/calculate/${assetId}`, data),
  calculateAll: (data) => api.post('/interest/calculate-all', data),
};

export default api;
