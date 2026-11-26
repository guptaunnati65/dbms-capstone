import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lms_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register' && path !== '/') {
        localStorage.removeItem('lms_token');
        localStorage.removeItem('lms_user');
      }
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || error?.message || fallback;

export const authService = {
  login: (credentials) => api.post('/auth/login', credentials).then((r) => r.data),
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload) => api.put('/auth/password', payload).then((r) => r.data),
};

export const bookService = {
  getAll: (params) => api.get('/books', { params }).then((r) => r.data),
  getById: (id) => api.get(`/books/${id}`).then((r) => r.data),
  create: (formData) =>
    api
      .post('/books', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  update: (id, formData) =>
    api
      .put(`/books/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  remove: (id) => api.delete(`/books/${id}`).then((r) => r.data),
};

export const memberService = {
  getAll: (params) => api.get('/members', { params }).then((r) => r.data),
  getById: (id) => api.get(`/members/${id}`).then((r) => r.data),
  create: (payload) => api.post('/members', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/members/${id}`, payload).then((r) => r.data),
  remove: (id, deactivate = false) =>
    api.delete(`/members/${id}`, { params: { deactivate } }).then((r) => r.data),
};

export const transactionService = {
  issue: (payload) => api.post('/transactions/issue', payload).then((r) => r.data),
  returnBook: (payload) => api.post('/transactions/return', payload).then((r) => r.data),
  getAll: (params) => api.get('/transactions', { params }).then((r) => r.data),
  getById: (id) => api.get(`/transactions/${id}`).then((r) => r.data),
};

export const reservationService = {
  create: (payload) => api.post('/reservations', payload).then((r) => r.data),
  getAll: (params) => api.get('/reservations', { params }).then((r) => r.data),
  update: (id, payload) => api.put(`/reservations/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/reservations/${id}`).then((r) => r.data),
};

export const fineService = {
  getAll: (params) => api.get('/fines', { params }).then((r) => r.data),
  pay: (id, payload) => api.put(`/fines/${id}/pay`, payload).then((r) => r.data),
};

export const dashboardService = {
  getStats: () => api.get('/dashboard/stats').then((r) => r.data),
  getAnalytics: () => api.get('/dashboard/analytics').then((r) => r.data),
};

export const settingService = {
  get: () => api.get('/settings').then((r) => r.data),
  update: (payload) => api.put('/settings', payload).then((r) => r.data),
};

export default api;
