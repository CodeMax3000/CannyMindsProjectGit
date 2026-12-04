import { api } from './client.js';

export function listMetadataFields(documentTypeId) {
  return api(`/document-types/${documentTypeId}/fields`);
}

export function createMetadataField(documentTypeId, payload) {
  return api(`/document-types/${documentTypeId}/fields`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateMetadataField(id, payload) {
  return api(`/metadata-fields/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export function deleteMetadataField(id) {
  return api(`/metadata-fields/${id}`, { method: 'DELETE' });
}
