import { z } from 'zod';

export const manualMetadataSchema = z.record(
  z.string(),
  z.union([z.string(), z.number(), z.null()]),
);

export function parseManualMetadata(raw) {
  if (raw === undefined || raw === null || raw === '') return {};
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      const error = new Error('metadata must be a JSON object');
      error.status = 400;
      throw error;
    }
  }
  const result = manualMetadataSchema.safeParse(parsed);
  if (!result.success) {
    const error = new Error('metadata must be an object of field keys and values');
    error.status = 400;
    error.details = result.error.flatten();
    throw error;
  }
  return result.data;
}
