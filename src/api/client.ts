import axios from 'axios';

const apiClient = axios.create({
  baseURL: 'http://localhost:5000/api',
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Helper: extract readable message from any API error shape
export function extractErrorMessage(err: any): string {
  const data = err?.response?.data;
  if (!data) return 'Network error. Please check your connection.';
  // Our middleware format: { message: "..." }
  if (data.message) return data.message;
  // FluentValidation format: { errors: { field: ["msg"] } }
  if (data.errors) {
    const messages = Object.values(data.errors).flat() as string[];
    return messages[0] ?? 'Validation failed.';
  }
  // ASP.NET title
  if (data.title) return data.title;
  return 'An unexpected error occurred.';
}

export default apiClient;
