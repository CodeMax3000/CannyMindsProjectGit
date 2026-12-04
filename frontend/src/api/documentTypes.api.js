import { api } from './client.js';

export function listDocumentTypes() {
  return api('/document-types');
}

export function createDocumentType(payload) {
  return api('/document-types', { method: 'POST', body: JSON.stringify(payload) });
}

export function updateDocumentType(id, payload) {
  return api(`/document-types/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export function deleteDocumentType(id) {
  return api(`/document-types/${id}`, { method: 'DELETE' });
}
