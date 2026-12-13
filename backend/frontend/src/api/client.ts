import axios from 'axios'

export const TOKEN_KEY = 'token'
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' })
api.interceptors.request.use((config) => {
  // localStorage is convenient for this SPA but an XSS bug could read this token; keep HTML injection disabled and sanitize any future rich content.
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) {
    localStorage.removeItem(TOKEN_KEY)
    window.location.assign('/login')
  }
  return Promise.reject(error)
})
