import { pool, withTransaction } from '../config/db.js';
import { HttpError } from '../utils/asyncHandler.js';
import { formatFieldValue, hasStoredValue } from '../utils/fieldValueFormatter.js';
import * as metadataFieldsRepo from '../repositories/metadataFields.repo.js';
import * as documentMetadataRepo from '../repositories/documentMetadata.repo.js';
import * as documentsRepo from '../repositories/documents.repo.js';

function assertDropdown(field, raw) {
  if (field.fieldType !== 'DROPDOWN') return;
  if (raw === null || raw === undefined || String(raw).trim() === '') return;
  const options = field.options || [];
  if (!options.includes(String(raw))) {
    throw new HttpError(400, `${field.name} must be one of the configured options`);
  }
}

function formatWithFieldContext(field, raw) {
  try {
    return formatFieldValue(field.fieldType, raw);
  } catch (error) {
    if (error instanceof HttpError) {
      error.message = `${field.name}: ${error.message}`;
    }
    throw error;
  }
}

export async function saveManualValues(documentId, documentTypeId, values, source, db = pool) {
  const fields = await metadataFieldsRepo.listByDocumentType(documentTypeId, db);
  const byKey = new Map(fields.map((field) => [field.fieldKey, field]));

  for (const [fieldKey, raw] of Object.entries(values || {})) {
    if (raw === null || raw === undefined || String(raw).trim() === '') continue;
    const field = byKey.get(fieldKey);
    if (!field) throw new HttpError(400, `Unknown metadata field: ${fieldKey}`);
    assertDropdown(field, raw);
    const formatted = formatWithFieldContext(field, raw);
    await documentMetadataRepo.upsert(
      {
        documentId,
        metadataFieldId: field.id,
        ...formatted,
        source,
      },
      db,
    );
  }
}

export async function replaceValues(documentId, values) {
  const document = await documentsRepo.findById(documentId, pool);
  if (!document) throw new HttpError(404, 'Document not found');
  const fields = await metadataFieldsRepo.listByDocumentType(document.documentTypeId, pool);

  for (const field of fields) {
    const raw = Object.prototype.hasOwnProperty.call(values, field.fieldKey)
      ? values[field.fieldKey]
      : undefined;
    if (field.isRequired && (raw === undefined || raw === null || String(raw).trim() === '')) {
      throw new HttpError(400, `${field.name} is required`);
    }
    assertDropdown(field, raw);
  }

  await withTransaction(async (db) => {
    for (const field of fields) {
      const raw = values[field.fieldKey];
      const formatted = formatWithFieldContext(field, raw ?? null);
      await documentMetadataRepo.upsert(
        {
          documentId,
          metadataFieldId: field.id,
          ...formatted,
          source: 'USER_EDITED',
        },
        db,
      );
    }
    await documentsRepo.touch(documentId, db);
  });
}

export async function applyOcrValues(documentId, extracted) {
  const existing = await documentMetadataRepo.listStoredByDocument(documentId, pool);
  const byFieldId = new Map(existing.map((row) => [row.metadataFieldId, row]));

  await withTransaction(async (db) => {
    for (const item of extracted) {
      const current = byFieldId.get(item.field.id);
      if (current?.source === 'USER_EDITED') continue;
      if (current?.source === 'MANUAL' && hasStoredValue(current)) continue;

      let formatted;
      try {
        assertDropdown(item.field, item.value);
        formatted = formatFieldValue(item.field.fieldType, item.value);
      } catch {
        continue;
      }
      if (formatted.valueText === null && formatted.valueNumber === null && formatted.valueDate === null) {
        continue;
      }
      await documentMetadataRepo.upsert(
        {
          documentId,
          metadataFieldId: item.field.id,
          ...formatted,
          source: 'OCR',
        },
        db,
      );
    }
  });
}
