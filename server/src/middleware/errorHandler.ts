import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';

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

  // Mongoose Validation Error -> HTTP 400
  if (err instanceof mongoose.Error.ValidationError || err.name === 'ValidationError') {
    const valErr = err as mongoose.Error.ValidationError;
    const details = valErr.errors
      ? Object.values(valErr.errors).map((e) => ({
          path: e.path,
          message: e.message,
        }))
      : undefined;

    res.status(400).json({
      error: {
        message: 'Validation failed',
        details,
      },
    });
    return;
  }

  // Mongoose Cast Error (e.g. invalid ObjectId format) -> HTTP 400
  if (err instanceof mongoose.Error.CastError || err.name === 'CastError') {
    const castErr = err as mongoose.Error.CastError;
    res.status(400).json({
      error: {
        message: `Invalid ${castErr.path}: ${castErr.value}`,
        details: [
          {
            path: castErr.path,
            message: castErr.message,
          },
        ],
      },
    });
    return;
  }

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
