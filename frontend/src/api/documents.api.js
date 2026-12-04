import { api } from './client.js';

export function listDocuments(limit = 10) {
  return api(`/documents?limit=${limit}`);
}

export function uploadDocument(formData) {
  return api('/documents', { method: 'POST', body: formData });
}

export function getDocument(id) {
  return api(`/documents/${id}`);
}

export function updateDocumentMetadata(id, values) {
  return api(`/documents/${id}/metadata`, {
    method: 'PUT',
    body: JSON.stringify({ values }),
  });
}

export function retryDocumentOcr(id) {
  return api(`/documents/${id}/retry-ocr`, { method: 'POST' });
}
