import { z } from 'zod';

export const fieldTypeSchema = z.enum(['TEXT', 'NUMBER', 'DATE', 'DROPDOWN']);

export const metadataFieldSchema = z.object({
  name: z.string().trim().min(1).max(120),
  fieldKey: z.string().trim().min(1).max(80).optional(),
  fieldType: fieldTypeSchema,
  isRequired: z.boolean().optional().default(false),
  options: z.array(z.string()).optional().nullable(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});
