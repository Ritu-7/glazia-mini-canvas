import { Request, Response, NextFunction } from 'express';
import { Canvas } from '../models/Canvas.model';
import { createHttpError } from '../middleware/errorHandler';

// ── POST /api/canvases ────────────────────────────────────────────────────────
export async function createCanvas(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const doc = await Canvas.create(req.body);
    res.status(201).json(doc);
  } catch (err) {
    next(err);
  }
}

// ── GET /api/canvases ─────────────────────────────────────────────────────────
// Returns lightweight list (no elements payload) for the canvas picker UI
export async function listCanvases(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const canvases = await Canvas.find({}, { name: 1, updatedAt: 1 }).sort({
      updatedAt: -1,
    });
    res.json(canvases);
  } catch (err) {
    next(err);
  }
}

// ── GET /api/canvases/:id ─────────────────────────────────────────────────────
export async function getCanvas(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const doc = await Canvas.findById(req.params.id);
    if (!doc) return next(createHttpError(404, 'Canvas not found'));
    res.json(doc);
  } catch (err) {
    next(err);
  }
}

// ── PUT /api/canvases/:id ─────────────────────────────────────────────────────
export async function updateCanvas(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const doc = await Canvas.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!doc) return next(createHttpError(404, 'Canvas not found'));
    res.json(doc);
  } catch (err) {
    next(err);
  }
}

// ── DELETE /api/canvases/:id ──────────────────────────────────────────────────
export async function deleteCanvas(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const doc = await Canvas.findByIdAndDelete(req.params.id);
    if (!doc) return next(createHttpError(404, 'Canvas not found'));
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
