import { Request, Response, NextFunction } from 'express';

/**
 * Centralised error handler.
 * All errors thrown/passed from route handlers land here.
 * Consistent envelope: { error: { message, details? } }
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[ErrorHandler]', err);

  // Check for a custom status code attached to the error
  const status = (err as Error & { status?: number }).status ?? 500;
  const message = status === 500 ? 'Internal server error' : err.message;

  res.status(status).json({ error: { message } });
}

/** Helper to create errors with a status code attached */
export function createHttpError(status: number, message: string): Error {
  const err = new Error(message) as Error & { status: number };
  err.status = status;
  return err;
}
