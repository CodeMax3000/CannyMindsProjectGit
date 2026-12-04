import { z } from 'zod';

export const searchSchema = z.object({
  documentTypeId: z.number().int().positive(),
  filters: z
    .array(
      z.object({
        fieldKey: z.string().trim().min(1),
        value: z.union([z.string(), z.number()]),
      }),
    )
    .min(1),
});
