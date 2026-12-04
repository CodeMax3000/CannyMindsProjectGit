import { api } from './client.js';

export function searchDocuments(payload) {
  return api('/search', { method: 'POST', body: JSON.stringify(payload) });
}
