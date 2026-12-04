import { asyncHandler, HttpError, parsePositiveInt } from '../utils/asyncHandler.js';
import { metadataFieldSchema } from '../validators/metadataField.validator.js';
import * as metadataFieldsService from '../services/metadataFields.service.js';

export const update = asyncHandler(async (req, res) => {
  const parsed = metadataFieldSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, 'Validation failed', parsed.error.flatten());
  const data = await metadataFieldsService.updateField(parsePositiveInt(req.params.id), parsed.data);
  res.json({ data });
});

export const remove = asyncHandler(async (req, res) => {
  await metadataFieldsService.deleteField(parsePositiveInt(req.params.id));
  res.status(204).send();
});
