import { z } from 'zod';
import { asyncHandler, HttpError, parsePositiveInt } from '../utils/asyncHandler.js';
import * as documentTypesService from '../services/documentTypes.service.js';
import { metadataFieldSchema } from '../validators/metadataField.validator.js';
import * as metadataFieldsService from '../services/metadataFields.service.js';

const documentTypeSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional().nullable(),
});

function parseBody(schema, body) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new HttpError(400, 'Validation failed', parsed.error.flatten());
  }
  return parsed.data;
}

export const list = asyncHandler(async (req, res) => {
  const data = await documentTypesService.listDocumentTypes();
  res.json({ data });
});

export const get = asyncHandler(async (req, res) => {
  const data = await documentTypesService.getDocumentType(parsePositiveInt(req.params.id));
  res.json({ data });
});

export const create = asyncHandler(async (req, res) => {
  const body = parseBody(documentTypeSchema, req.body);
  const data = await documentTypesService.createDocumentType(body);
  res.status(201).json({ data });
});

export const update = asyncHandler(async (req, res) => {
  const body = parseBody(documentTypeSchema, req.body);
  const data = await documentTypesService.updateDocumentType(parsePositiveInt(req.params.id), body);
  res.json({ data });
});

export const remove = asyncHandler(async (req, res) => {
  await documentTypesService.deleteDocumentType(parsePositiveInt(req.params.id));
  res.status(204).send();
});

export const listFields = asyncHandler(async (req, res) => {
  const data = await metadataFieldsService.listFields(
    parsePositiveInt(req.params.documentTypeId, 'documentTypeId'),
  );
  res.json({ data });
});

export const createField = asyncHandler(async (req, res) => {
  const body = parseBody(metadataFieldSchema, req.body);
  const data = await metadataFieldsService.createField(
    parsePositiveInt(req.params.documentTypeId, 'documentTypeId'),
    body,
  );
  res.status(201).json({ data });
});
