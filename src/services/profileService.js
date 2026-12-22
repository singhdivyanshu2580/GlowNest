import { apiRequest } from './authService';

export async function fetchUserProfile(signal) {
  return apiRequest('/api/profile', { method: 'GET', signal });
}

export async function fetchProfileCompletion(signal) {
  return apiRequest('/api/profile/completion', { method: 'GET', signal });
}

export async function saveUserProfile(profilePayload) {
  return apiRequest('/api/profile', {
    method: 'PUT',
    requiresCsrf: true,
    body: profilePayload,
  });
}
