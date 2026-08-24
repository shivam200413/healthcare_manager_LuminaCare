import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.https://healthcare-manager-luminacare.onrender.com || '/api'
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error.response?.data || error);
  }
);

export const authAPI = {
  register: (data) => client.post('/auth/register', data),
  login: (data) => client.post('/auth/login', data),
  me: () => client.get('/auth/me'),
};

export const doctorAPI = {
  getAll: (params) => client.get('/doctors', { params }),
  getProfile: (doctorId) => client.get(`/doctors/${doctorId}/profile`),
  getSlots: (doctorId, date) => client.get(`/doctors/${doctorId}/slots`, { params: { date } }),
  getQueue: (date) => client.get('/doctors/queue/today', { params: { date } }),
  generateSlots: (data) => client.post('/doctors/slots/generate', data),
};

export const appointmentAPI = {
  hold: (slotId) => client.post('/appointments/hold', { slotId }),
  confirm: (data) => client.post('/appointments/confirm', data),
  getMyAppointments: (status) => client.get('/appointments/my', { params: { status } }),
  getById: (id) => client.get(`/appointments/${id}`),
  submitPostVisit: (id, data) => client.post(`/appointments/${id}/post-visit`, data),
  cancel: (id) => client.patch(`/appointments/${id}/cancel`),
};

export const adminAPI = {
  getStats: () => client.get('/admin/stats'),
  listUsers: (role) => client.get('/admin/users', { params: { role } }),
  listDoctors: () => client.get('/admin/doctors'),
  createDoctor: (data) => client.post('/admin/doctors', data),
  updateDoctor: (doctorId, data) => client.patch(`/admin/doctors/${doctorId}`, data),
  getDoctorSlots: (doctorId, params) => client.get(`/admin/doctors/${doctorId}/slots`, { params }),
  previewLeave: (doctorId, leaveDate) => client.get(`/admin/doctors/${doctorId}/leave/preview`, { params: { leaveDate } }),
  applyLeave: (doctorId, data) => client.post(`/admin/doctors/${doctorId}/leave`, data),
};

export const calendarAPI = {
  getAuthUrl: () => client.get('/calendar/auth'),
  disconnect: () => client.delete('/calendar/disconnect'),
};

export default client;
