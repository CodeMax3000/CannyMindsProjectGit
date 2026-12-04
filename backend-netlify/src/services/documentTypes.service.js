import { pool } from '../config/db.js';
import { HttpError } from '../utils/asyncHandler.js';
import { toFieldKey } from '../utils/fieldKeyNormalizer.js';
import * as documentTypesRepo from '../repositories/documentTypes.repo.js';

function slugFromName(name) {
  const slug = toFieldKey(name);
  if (!slug) throw new HttpError(400, 'Document type name must contain letters or numbers');
  return slug;
}

export async function listDocumentTypes() {
  return documentTypesRepo.list(pool);
}

export async function getDocumentType(id) {
  const documentType = await documentTypesRepo.findById(id, pool);
  if (!documentType) throw new HttpError(404, 'Document type not found');
  return documentType;
}

export async function createDocumentType({ name, description }) {
  const slug = slugFromName(name);
  try {
    return await documentTypesRepo.create({ name: name.trim(), slug, description }, pool);
  } catch (error) {
    if (error.code === '23505') throw new HttpError(409, 'A document type with this name already exists');
    throw error;
  }
}

export async function updateDocumentType(id, { name, description }) {
  await getDocumentType(id);
  const slug = slugFromName(name);
  try {
    return await documentTypesRepo.update(id, { name: name.trim(), slug, description }, pool);
  } catch (error) {
    if (error.code === '23505') throw new HttpError(409, 'A document type with this name already exists');
    throw error;
  }
}

export async function deleteDocumentType(id) {
  await getDocumentType(id);
  try {
    await documentTypesRepo.remove(id, pool);
  } catch (error) {
    if (error.code === '23503') {
      throw new HttpError(409, 'This document type has uploaded documents and cannot be deleted');
    }
    throw error;
  }
}
