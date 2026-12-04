import { pool } from '../config/db.js';
import { HttpError } from '../utils/asyncHandler.js';
import { toFieldKey } from '../utils/fieldKeyNormalizer.js';
import * as documentTypesRepo from '../repositories/documentTypes.repo.js';
import * as metadataFieldsRepo from '../repositories/metadataFields.repo.js';

function normalizeOptions(options) {
  const unique = [];
  for (const option of options || []) {
    const value = String(option).trim();
    if (value && !unique.includes(value)) unique.push(value);
  }
  return unique;
}

function prepareField(input, existing) {
  const fieldType = input.fieldType;
  let options = null;
  if (fieldType === 'DROPDOWN') {
    options = normalizeOptions(input.options);
    if (options.length === 0) {
      throw new HttpError(400, 'Dropdown fields need at least one option');
    }
  }
  return {
    name: input.name.trim(),
    fieldType,
    isRequired: Boolean(input.isRequired),
    options,
    sortOrder: input.sortOrder ?? existing?.sortOrder ?? 0,
  };
}

export async function listFields(documentTypeId) {
  const documentType = await documentTypesRepo.findById(documentTypeId, pool);
  if (!documentType) throw new HttpError(404, 'Document type not found');
  return metadataFieldsRepo.listByDocumentType(documentTypeId, pool);
}

export async function createField(documentTypeId, input) {
  const documentType = await documentTypesRepo.findById(documentTypeId, pool);
  if (!documentType) throw new HttpError(404, 'Document type not found');

  const fieldKey = toFieldKey(input.fieldKey || input.name);
  if (!fieldKey) throw new HttpError(400, 'Field name must contain letters or numbers');

  let sortOrder = input.sortOrder;
  if (sortOrder === undefined || sortOrder === null) {
    const fields = await metadataFieldsRepo.listByDocumentType(documentTypeId, pool);
    sortOrder = fields.reduce((max, field) => Math.max(max, field.sortOrder), 0) + 1;
  }

  const field = prepareField({ ...input, sortOrder });
  try {
    return await metadataFieldsRepo.create({ ...field, documentTypeId, fieldKey }, pool);
  } catch (error) {
    if (error.code === '23505') throw new HttpError(409, 'A field with this key already exists');
    throw error;
  }
}

export async function updateField(id, input) {
  const existing = await metadataFieldsRepo.findById(id, pool);
  if (!existing) throw new HttpError(404, 'Metadata field not found');
  const field = prepareField(input, existing);
  return metadataFieldsRepo.update(id, field, pool);
}

export async function deleteField(id) {
  const existing = await metadataFieldsRepo.findById(id, pool);
  if (!existing) throw new HttpError(404, 'Metadata field not found');
  await metadataFieldsRepo.remove(id, pool);
}
