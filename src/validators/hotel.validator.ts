import { z } from 'zod';

export const hotelQuerySchema = z
  .object({
    city: z
      .string({ required_error: 'city query parameter is required' })
      .trim()
      .min(1, 'city must not be empty')
      .max(100, 'city must be at most 100 characters'),
    minPrice: z
      .string()
      .optional()
      .transform((value, ctx) => {
        if (value === undefined || value === '') {
          return undefined;
        }
        const parsed = Number(value);
        if (!Number.isFinite(parsed) || parsed < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'minPrice must be a non-negative number',
          });
          return z.NEVER;
        }
        return parsed;
      }),
    maxPrice: z
      .string()
      .optional()
      .transform((value, ctx) => {
        if (value === undefined || value === '') {
          return undefined;
        }
        const parsed = Number(value);
        if (!Number.isFinite(parsed) || parsed < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'maxPrice must be a non-negative number',
          });
          return z.NEVER;
        }
        return parsed;
      }),
  })
  .superRefine((data, ctx) => {
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'minPrice cannot be greater than maxPrice',
        path: ['minPrice'],
      });
    }
  });

export type HotelQueryInput = z.infer<typeof hotelQuerySchema>;

export const supplierQuerySchema = z.object({
  city: z
    .string({ required_error: 'city query parameter is required' })
    .trim()
    .min(1, 'city must not be empty')
    .max(100, 'city must be at most 100 characters'),
});
