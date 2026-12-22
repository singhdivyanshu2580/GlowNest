import { apiRequest } from './authService';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export class ProductServiceError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ProductServiceError';
    this.status = status;
  }
}

export async function fetchProductsByCategory({ categorySlug, page = 1, limit = 24, signal }) {
  const params = new URLSearchParams({
    category: categorySlug,
    page: String(page),
    limit: String(limit),
  });

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/products?${params.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new ProductServiceError('Unable to connect to the server. Please try again.', 0);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const fallback =
      response.status === 502 || response.status === 504
        ? 'Unable to connect to the server. Please try again.'
        : 'Unable to load products right now. Please try again.';
    throw new ProductServiceError(data?.message || fallback, response.status);
  }

  return data;
}

export async function fetchAuthenticatedCategories(signal) {
  return apiRequest('/api/user/products/categories', { method: 'GET', signal });
}

export async function fetchAuthenticatedFilterOptions(categorySlug = 'all', signal) {
  const params = new URLSearchParams();
  if (categorySlug && categorySlug !== 'all') {
    params.set('category', categorySlug);
  }
  const qs = params.toString();
  return apiRequest(`/api/user/products/filters${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    signal,
  });
}

export async function fetchAuthenticatedProducts(filters = {}, signal) {
  const params = new URLSearchParams();

  if (filters.category && filters.category !== 'all') {
    params.set('category', filters.category);
  }
  if (Array.isArray(filters.categories) && filters.categories.length > 0) {
    filters.categories.forEach((c) => params.append('categories', c));
  }
  if (Array.isArray(filters.brands)) {
    filters.brands.forEach((b) => params.append('brand', b));
  }
  if (Array.isArray(filters.subcategories)) {
    filters.subcategories.forEach((s) => params.append('subcategory', s));
  }
  if (Array.isArray(filters.suitableTypes)) {
    filters.suitableTypes.forEach((t) => params.append('suitableType', t));
  }
  if (Array.isArray(filters.concerns)) {
    filters.concerns.forEach((c) => params.append('concern', c));
  }
  if (filters.gender && filters.gender !== 'all') {
    params.set('gender', filters.gender);
  }
  if (filters.minPrice !== '' && filters.minPrice !== null && filters.minPrice !== undefined) {
    params.set('minPrice', String(filters.minPrice));
  }
  if (filters.maxPrice !== '' && filters.maxPrice !== null && filters.maxPrice !== undefined) {
    params.set('maxPrice', String(filters.maxPrice));
  }
  if (filters.search && filters.search.trim()) {
    params.set('search', filters.search.trim());
  }
  if (filters.sort && filters.sort !== 'default') {
    params.set('sort', filters.sort);
  }
  params.set('page', String(filters.page || 1));
  params.set('limit', String(filters.limit || 24));

  return apiRequest(`/api/user/products?${params.toString()}`, {
    method: 'GET',
    signal,
  });
}

export async function fetchProfileMatchedProducts(limit = 8, signal) {
  return apiRequest(`/api/user/products/matched?limit=${limit}`, {
    method: 'GET',
    signal,
  });
}

export async function fetchAuthenticatedProductDetails(productId, signal) {
  return apiRequest(`/api/user/products/${encodeURIComponent(productId)}`, {
    method: 'GET',
    signal,
  });
}
