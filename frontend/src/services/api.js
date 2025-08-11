import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  timeout: 4000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function getLocal() {
  try {
    const raw = localStorage.getItem('portfolio_data')
    return raw ? JSON.parse(raw) : { sections: [] }
  } catch {
    return { sections: [] }
  }
}

function setLocal(data) {
  localStorage.setItem('portfolio_data', JSON.stringify(data))
}

export async function login(username, password) {
  try {
    const res = await api.post('/login', { username, password })
    return res.data
  } catch (e) {
    const token = btoa(username || 'demo')
    return { token }
  }
}

export async function fetchMe() {
  try {
    const res = await api.get('/me')
    return res.data
  } catch {
    const token = localStorage.getItem('auth_token')
    return { username: token ? atob(token) : 'demo' }
  }
}

export async function loadPortfolio() {
  try {
    const res = await api.get('/portfolio')
    return res.data
  } catch {
    return getLocal()
  }
}

export async function savePortfolio(data) {
  try {
    const res = await api.post('/portfolio', data)
    return res.data
  } catch {
    setLocal(data)
    return { ok: true }
  }
}

export default api