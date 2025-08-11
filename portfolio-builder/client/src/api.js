export const API_BASE = import.meta.env.VITE_API_BASE || '/api';

let authToken = localStorage.getItem('pb_token') || '';
let authEmail = localStorage.getItem('pb_email') || '';

export function setAuth(token, email) {
  authToken = token;
  authEmail = email;
  if (token) {
    localStorage.setItem('pb_token', token);
  } else {
    localStorage.removeItem('pb_token');
  }
  if (email) {
    localStorage.setItem('pb_email', email);
  } else {
    localStorage.removeItem('pb_email');
  }
}

export function getAuth() {
  return { token: authToken, email: authEmail };
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 204) return null;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json.error || `Request failed with ${res.status}`;
    throw new Error(message);
  }
  return json;
}

export async function login(email, password) {
  const data = await request('/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  setAuth(data.token, data.email);
  return data;
}

export async function fetchSections() {
  const data = await request('/sections', { method: 'GET' });
  return data.sections || [];
}

export async function saveSections(sections) {
  await request('/sections', { method: 'PUT', body: JSON.stringify({ sections }) });
}

export async function addSection(title, content) {
  const data = await request('/sections', { method: 'POST', body: JSON.stringify({ title, content }) });
  return data.section;
}

export async function deleteSection(id) {
  await request(`/sections/${id}`, { method: 'DELETE' });
}