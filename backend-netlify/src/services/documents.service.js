import { access, readFile, writeFile } from 'fs/promises';
import { env } from '../config/env.js';
import { ensureUploadDir } from '../config/storage.js';
import { pool, withTransaction } from '../config/db.js';
import { HttpError } from '../utils/asyncHandler.js';
import { displayValue, formatNumber } from '../utils/fieldValueFormatter.js';
import * as documentsRepo from '../repositories/documents.repo.js';
import * as documentFilesRepo from '../repositories/documentFiles.repo.js';
import * as documentTypesRepo from '../repositories/documentTypes.repo.js';
import * as documentMetadataRepo from '../repositories/documentMetadata.repo.js';
import * as metadataFieldsRepo from '../repositories/metadataFields.repo.js';
import { saveManualValues, replaceValues, applyOcrValues } from './documentMetadata.service.js';
import { enqueueOcrJob } from '../queues/ocr.queue.js';
import { absolutePath } from '../storage/localFileStorage.js';
import { cleanOcrText } from '../ocr/textCleaner.js';
import { runOcrPipeline } from '../ocr/ocrPipeline.js';
import { extractDocumentFields } from '../ocr/extractors/documentExtractor.js';

function presentField(row) {
  const fieldType = row.field_type;
  return {
    id: Number(row.id),
    name: row.name,
    fieldKey: row.field_key,
    fieldType,
    isRequired: row.is_required,
    options: row.options,
    sortOrder: row.sort_order,
    value: displayValue(fieldType, row),
    source: row.source || null,
  };
}

export async function getDocument(id) {
  const document = await documentsRepo.findById(id, pool);
  if (!document) throw new HttpError(404, 'Document not found');
  const rows = await documentMetadataRepo.listByDocument(id, pool);
  return {
    id: document.id,
    originalFilename: document.originalFilename,
    mimeType: document.mimeType,
    fileSizeBytes: document.fileSizeBytes,
    ocrStatus: document.ocrStatus,
    ocrError: document.ocrError,
    uploadedAt: document.uploadedAt,
    processedAt: document.processedAt,
    updatedAt: document.updatedAt,
    fileUrl: `/api/documents/${document.id}/file`,
    documentType: {
      id: document.documentTypeId,
      name: document.documentTypeName,
      slug: document.documentTypeSlug,
      description: document.documentTypeDescription,
    },
    fields: rows.map(presentField),
  };
}

async function persistFileBackup(documentId, storagePath) {
  if (!env.isServerless) return;
  try {
    const content = await readFile(absolutePath(storagePath));
    await documentFilesRepo.save(documentId, content, pool);
  } catch (error) {
    console.warn('Could not persist file backup in database:', error.message);
  }
}

async function ensureStoredFileOnDisk(document) {
  const filePath = absolutePath(document.storagePath);
  try {
    await access(filePath);
    return filePath;
  } catch {
    const content = await getStoredFileBuffer(document.id);
    if (!content) {
      throw new Error('Stored file is missing from local and database storage');
    }
    await ensureUploadDir();
    await writeFile(filePath, content);
    return filePath;
  }
}

async function runOcrInline(documentId) {
  try {
    await processOcrJob(documentId);
  } catch (error) {
    await markOcrFailed(documentId, error.message || 'OCR failed');
  }
}

async function runOrEnqueueOcr(documentId) {
  if (env.ocrInline) {
    await runOcrInline(documentId);
    return;
  }

  try {
    await enqueueOcrJob(documentId);
  } catch (error) {
    console.warn('Queue unavailable, running OCR inline:', error.message);
    await runOcrInline(documentId);
  }
}

export async function createDocument({ documentTypeId, file, metadata }) {
  const documentType = await documentTypesRepo.findById(documentTypeId, pool);
  if (!documentType) throw new HttpError(404, 'Document type not found');

  const created = await withTransaction(async (db) => {
    const document = await documentsRepo.create(
      {
        documentTypeId,
        originalFilename: file.originalname,
        storagePath: file.filename,
        mimeType: file.mimetype,
        fileSizeBytes: file.size,
      },
      db,
    );
    await saveManualValues(document.id, documentTypeId, metadata, 'MANUAL', db);
    return document;
  });

  await persistFileBackup(created.id, file.filename);
  await runOrEnqueueOcr(created.id);

  return getDocument(created.id);
}

export async function updateDocumentMetadata(id, values) {
  await replaceValues(id, values);
  return getDocument(id);
}

export async function getStoredFile(id) {
  const document = await documentsRepo.findById(id, pool);
  if (!document) throw new HttpError(404, 'Document not found');
  return {
    id: document.id,
    absolutePath: absolutePath(document.storagePath),
    mimeType: document.mimeType,
    originalFilename: document.originalFilename,
  };
}

export async function getStoredFileBuffer(id) {
  try {
    return await documentFilesRepo.findByDocumentId(id, pool);
  } catch {
    return null;
  }
}

export async function listRecentDocuments(limit = 20) {
  const rows = await documentsRepo.listRecent(limit, pool);
  return rows.map(presentSearchRow);
}

export async function retryOcr(id) {
  const document = await documentsRepo.findById(id, pool);
  if (!document) throw new HttpError(404, 'Document not found');
  if (document.ocrStatus !== 'FAILED') {
    throw new HttpError(409, 'Only failed OCR jobs can be retried');
  }
  await documentsRepo.resetOcrToQueued(id, pool);
  await runOrEnqueueOcr(id);
  return getDocument(id);
}

export async function markOcrFailed(documentId, message) {
  await documentsRepo.updateOcrStatus(
    documentId,
    { status: 'FAILED', error: message || 'OCR failed', processed: true },
    pool,
  );
}

export async function processOcrJob(documentId) {
  const document = await documentsRepo.findById(documentId, pool);
  if (!document) return;

  await documentsRepo.updateOcrStatus(documentId, { status: 'PROCESSING', error: null }, pool);

  const filePath = await ensureStoredFileOnDisk(document);
  const text = cleanOcrText(
    await runOcrPipeline({
      filePath,
      mimeType: document.mimeType,
    }),
  );

  const fields = await metadataFieldsRepo.listByDocumentType(document.documentTypeId, pool);
  const extracted = extractDocumentFields(text, fields);
  await applyOcrValues(documentId, extracted);
  await documentsRepo.updateOcrStatus(documentId, { status: 'COMPLETED', error: null, processed: true }, pool);
}

export function presentSearchRow(row) {
  return {
    id: row.id,
    originalFilename: row.originalFilename,
    mimeType: row.mimeType,
    ocrStatus: row.ocrStatus,
    ocrError: row.ocrError || null,
    uploadedAt: row.uploadedAt,
    documentType: {
      id: row.documentTypeId,
      name: row.documentTypeName,
    },
    metadata: (row.metadata || []).map((item) => ({
      name: item.name,
      fieldKey: item.fieldKey,
      value: item.fieldType === 'NUMBER' ? formatNumber(item.value) : item.value,
    })),
  };
}
