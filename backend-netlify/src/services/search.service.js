import { pool } from '../config/db.js';
import { HttpError } from '../utils/asyncHandler.js';
import { normalizeDate } from '../utils/fieldValueFormatter.js';
import * as documentTypesRepo from '../repositories/documentTypes.repo.js';
import * as metadataFieldsRepo from '../repositories/metadataFields.repo.js';
import * as documentsRepo from '../repositories/documents.repo.js';
import { presentSearchRow } from './documents.service.js';

export async function searchDocuments({ documentTypeId, filters }) {
  const documentType = await documentTypesRepo.findById(documentTypeId, pool);
  if (!documentType) throw new HttpError(404, 'Document type not found');

  const fields = await metadataFieldsRepo.listByDocumentType(documentTypeId, pool);
  const byKey = new Map(fields.map((field) => [field.fieldKey, field]));
  const prepared = [];

  for (const filter of filters) {
    const value = String(filter.value ?? '').trim();
    if (!value) continue;
    const field = byKey.get(filter.fieldKey);
    if (!field) throw new HttpError(400, `Unknown metadata field: ${filter.fieldKey}`);

    if (field.fieldType === 'NUMBER') {
      const number = Number(value.replace(/,/g, ''));
      if (!Number.isFinite(number)) throw new HttpError(400, `${field.name} must be a number`);
      prepared.push({ metadataFieldId: field.id, fieldType: field.fieldType, value: number });
    } else if (field.fieldType === 'DATE') {
      const iso = normalizeDate(value);
      if (!iso) throw new HttpError(400, `${field.name} must be a valid date`);
      prepared.push({ metadataFieldId: field.id, fieldType: field.fieldType, value: iso });
    } else {
      prepared.push({ metadataFieldId: field.id, fieldType: field.fieldType, value });
    }
  }

  if (prepared.length === 0) {
    throw new HttpError(400, 'Enter at least one metadata value to search');
  }

  const rows = await documentsRepo.searchByMetadata(documentTypeId, prepared, pool);
  return rows.map(presentSearchRow);
}
