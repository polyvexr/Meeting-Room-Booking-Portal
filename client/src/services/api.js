import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const registerEmployee = (data) => api.post('/auth/register', data);
export const loginUser = (data) => api.post('/auth/login', data);
export const fetchCurrentUser = () => api.get('/auth/me');

// Users (Admin)
export const getFacilitiesManagers = () => api.get('/users/facilities-managers');
export const createFacilitiesManager = (data) => api.post('/users/facilities-managers', data);

// Buildings
export const getBuildings = (params) => api.get('/buildings', { params });
export const createBuilding = (data) => api.post('/buildings', data);
export const updateBuilding = (id, data) => api.put(`/buildings/${id}`, data);
export const deactivateBuilding = (id) => api.patch(`/buildings/${id}/deactivate`);

// Floors
export const getFloors = (params) => api.get('/floors', { params });
export const createFloor = (data) => api.post('/floors', data);
export const updateFloor = (id, data) => api.put(`/floors/${id}`, data);

// Rooms
export const getRooms = (params) => api.get('/rooms', { params });
export const getRoomById = (id) => api.get(`/rooms/${id}`);
export const createRoom = (data) => api.post('/rooms', data);
export const updateRoom = (id, data) => api.put(`/rooms/${id}`, data);
export const deactivateRoom = (id) => api.patch(`/rooms/${id}/deactivate`);

// Bookings
export const getAvailableSlots = (params) => api.get('/bookings/available-slots', { params });
export const getBookings = (params) => api.get('/bookings', { params });
export const getBookingById = (id) => api.get(`/bookings/${id}`);
export const createBooking = (data) => api.post('/bookings', data);
export const cancelBooking = (id) => api.patch(`/bookings/${id}/cancel`);
export const rescheduleBooking = (id, data) => api.patch(`/bookings/${id}/reschedule`, data);

export default api;
