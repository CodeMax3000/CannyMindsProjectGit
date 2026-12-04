import { access } from 'fs/promises';
import { createReadStream } from 'fs';
import { asyncHandler, HttpError, parsePositiveInt } from '../utils/asyncHandler.js';
import { parseManualMetadata } from '../validators/documentUpload.validator.js';
import { metadataUpdateSchema } from '../validators/metadataUpdate.validator.js';
import * as documentsService from '../services/documents.service.js';
import { removeStoredFile } from '../storage/localFileStorage.js';

export const list = asyncHandler(async (req, res) => {
  const limit = req.query.limit ? Math.min(parsePositiveInt(req.query.limit, 'limit'), 100) : 20;
  const data = await documentsService.listRecentDocuments(limit);
  res.json({ data });
});

export const create = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'A PDF or image file is required');

  try {
    const documentTypeId = parsePositiveInt(req.body.documentTypeId, 'documentTypeId');
    const metadata = parseManualMetadata(req.body.metadata);
    const data = await documentsService.createDocument({
      documentTypeId,
      file: req.file,
      metadata,
    });
    res.status(201).json({ data });
  } catch (error) {
    await removeStoredFile(req.file.filename);
    throw error;
  }
});

export const get = asyncHandler(async (req, res) => {
  const data = await documentsService.getDocument(parsePositiveInt(req.params.id));
  res.json({ data });
});

export const updateMetadata = asyncHandler(async (req, res) => {
  const parsed = metadataUpdateSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, 'Validation failed', parsed.error.flatten());
  const data = await documentsService.updateDocumentMetadata(
    parsePositiveInt(req.params.id),
    parsed.data.values,
  );
  res.json({ data });
});

export const retryOcr = asyncHandler(async (req, res) => {
  const data = await documentsService.retryOcr(parsePositiveInt(req.params.id));
  res.json({ data });
});

export const file = asyncHandler(async (req, res, next) => {
  const stored = await documentsService.getStoredFile(parsePositiveInt(req.params.id));
  const filename = stored.originalFilename.replace(/["\r\n]/g, '');

  try {
    await access(stored.absolutePath);
    res.setHeader('Content-Type', stored.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    createReadStream(stored.absolutePath).on('error', next).pipe(res);
  } catch {
    const buffer = await documentsService.getStoredFileBuffer(stored.id);
    if (!buffer) {
      throw new HttpError(404, 'Stored file is missing');
    }
    res.setHeader('Content-Type', stored.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.send(buffer);
  }
});
