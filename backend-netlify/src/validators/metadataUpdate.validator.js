import { z } from 'zod';

export const metadataUpdateSchema = z.object({
  values: z.record(z.string(), z.union([z.string(), z.number(), z.null()])),
});
