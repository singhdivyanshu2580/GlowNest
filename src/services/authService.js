const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const CSRF_COOKIE_NAME = 'glownest_csrf';

let cachedCsrfToken = '';

export class AuthServiceError extends Error {
  constructor(message, status = 0, fieldErrors = {}) {
    super(message);
    this.name = 'AuthServiceError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function buildUrl(path) {
  return `${API_BASE_URL}${path}`;
}

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return '';
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function resolveFallbackErrorMessage(status) {
  if (status === 429) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  if (status === 502 || status === 504) {
    return 'Unable to connect to the server. Please try again.';
  }
  if (status === 503) {
    return 'Service is temporarily unavailable. Please try again.';
  }
  if (status >= 500) {
    return 'An unexpected server error occurred. Please try again.';
  }
  return 'Unable to complete request. Please try again.';
}

export async function apiRequest(path, options = {}, hasRetriedCsrf = false) {
  const { method = 'GET', body, headers = {}, requiresCsrf = false, signal } = options;

  const finalHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (requiresCsrf) {
    let csrfToken = readCookie(CSRF_COOKIE_NAME) || cachedCsrfToken;
    if (!csrfToken) {
      csrfToken = await fetchCsrfToken();
    }
    if (csrfToken) {
      finalHeaders['X-CSRF-Token'] = csrfToken;
    }
  }

  let response;
  try {
    response = await fetch(buildUrl(path), {
      method,
      credentials: 'include',
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new AuthServiceError('Unable to connect to the server. Please try again.', 0);
  }

  const data = await parseJsonSafe(response);

  if (data?.csrfToken) {
    cachedCsrfToken = data.csrfToken;
  }

  // If CSRF token became stale (e.g., backend dev server restarted), refresh once and retry
  if (response.status === 403 && requiresCsrf && !hasRetriedCsrf) {
    cachedCsrfToken = '';
    const refreshed = await fetchCsrfToken();
    if (refreshed) {
      return apiRequest(path, options, true);
    }
  }

  if (!response.ok) {
    throw new AuthServiceError(
      data?.message || resolveFallbackErrorMessage(response.status),
      response.status,
      data?.errors || {}
    );
  }

  return data;
}

const request = apiRequest;

export async function fetchCsrfToken() {
  const data = await request('/api/auth/csrf', { method: 'GET' });
  cachedCsrfToken = data?.csrfToken || readCookie(CSRF_COOKIE_NAME) || '';
  return cachedCsrfToken;
}

export async function signupUser({ email, password, confirmPassword }) {
  return request('/api/auth/signup', {
    method: 'POST',
    requiresCsrf: true,
    body: { email, password, confirmPassword },
  });
}

export async function loginUser({ email, password }) {
  return request('/api/auth/login', {
    method: 'POST',
    requiresCsrf: true,
    body: { email, password },
  });
}

export async function logoutUser() {
  return request('/api/auth/logout', {
    method: 'POST',
    requiresCsrf: true,
  });
}

export async function fetchCurrentUser() {
  return request('/api/auth/me', {
    method: 'GET',
  });
}
