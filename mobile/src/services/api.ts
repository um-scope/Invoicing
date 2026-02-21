import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const API_URL = __DEV__
  ? 'http://10.0.2.2:5000/api'  // Android emulator
  : 'https://api.smartinvoice.ng/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = await AsyncStorage.getItem('refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_URL}/auth/refresh`, { refresh_token: refreshToken });
          const { token } = res.data;
          await AsyncStorage.setItem('token', token);
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        } catch {
          await AsyncStorage.multiRemove(['token', 'refresh_token', 'user']);
        }
      }
    }
    return Promise.reject(error);
  }
);

// API functions
export const authAPI = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  register: (data: object) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const invoicesAPI = {
  getAll: (params?: object) => api.get('/invoices', { params }),
  getOne: (id: string) => api.get(`/invoices/${id}`),
  create: (data: object) => api.post('/invoices', data),
  update: (id: string, data: object) => api.put(`/invoices/${id}`, data),
  delete: (id: string) => api.delete(`/invoices/${id}`),
  send: (id: string) => api.post(`/invoices/${id}/send`),
  markPaid: (id: string, data: object) => api.post(`/invoices/${id}/pay`, data),
  generatePaymentLink: (id: string, provider: string) => api.post(`/invoices/${id}/payment-link`, { provider }),
  downloadPdf: (id: string) => api.get(`/invoices/${id}/pdf`, { responseType: 'blob' }),
};

export const clientsAPI = {
  getAll: (params?: object) => api.get('/clients', { params }),
  getOne: (id: string) => api.get(`/clients/${id}`),
  create: (data: object) => api.post('/clients', data),
  update: (id: string, data: object) => api.put(`/clients/${id}`, data),
  delete: (id: string) => api.delete(`/clients/${id}`),
};

export const dashboardAPI = {
  getDashboard: () => api.get('/dashboard'),
  getRevenueReport: (year: number) => api.get('/dashboard/reports/revenue', { params: { year } }),
};

export const expensesAPI = {
  getAll: (params?: object) => api.get('/expenses', { params }),
  create: (data: object) => api.post('/expenses', data),
  delete: (id: string) => api.delete(`/expenses/${id}`),
};

export const paymentsAPI = {
  getAll: (params?: object) => api.get('/payments', { params }),
  verify: (reference: string, provider: string) => api.get('/payments/verify', { params: { reference, provider } }),
};

export const notificationsAPI = {
  getAll: (params?: object) => api.get('/settings/notifications', { params }),
  markRead: (id: string) => api.put(`/settings/notifications/${id}/read`),
};
