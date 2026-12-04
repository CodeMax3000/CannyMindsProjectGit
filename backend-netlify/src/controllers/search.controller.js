import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import { searchSchema } from '../validators/search.validator.js';
import * as searchService from '../services/search.service.js';

export const search = asyncHandler(async (req, res) => {
  const parsed = searchSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, 'Validation failed', parsed.error.flatten());
  const data = await searchService.searchDocuments(parsed.data);
  res.json({ data });
});
