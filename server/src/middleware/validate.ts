import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

type Target = 'body' | 'params';

/**
 * Generic Zod validation middleware factory.
 * Validates req[target] against schema and replaces it with the parsed
 * (coerced + defaulted) value, so controllers always see clean data.
 */
export function validate(schema: ZodSchema, target: Target = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      res.status(400).json({
        error: {
          message: 'Validation failed',
          details: (result.error as ZodError).errors.map((e) => ({
            path:    e.path.join('.'),
            message: e.message,
          })),
        },
      });
      return;
    }
    // Replace with the parsed value so controllers get defaults applied
    // Double cast needed: Request is not directly indexable by string
    (req as unknown as Record<string, unknown>)[target] = result.data;
    next();
  };
}
