import { z } from 'zod';

// ── Reusable ObjectId param ───────────────────────────────────────────────────
export const idParamSchema = z.object({
  id: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid canvas ID format'),
});

// ── Per-type element schemas (discriminated union) ────────────────────────────
// Each type enforces only the fields it actually needs.

const baseElement = z.object({
  id:       z.string().min(1),
  x:        z.number(),
  y:        z.number(),
  rotation: z.number().default(0),
  fill:     z.string().default('#3b82f6'),
});

const rectElementSchema = baseElement.extend({
  type:   z.literal('rect'),
  width:  z.number().positive(),
  height: z.number().positive(),
});

const circleElementSchema = baseElement.extend({
  type:   z.literal('circle'),
  radius: z.number().positive(),
});

const textElementSchema = baseElement.extend({
  type:     z.literal('text'),
  width:    z.number().positive().optional(),
  height:   z.number().positive().optional(),
  text:     z.string().default(''),
  fontSize: z.number().positive().default(16),
});

export const elementSchema = z.discriminatedUnion('type', [
  rectElementSchema,
  circleElementSchema,
  textElementSchema,
]);

// ── Canvas body schemas ───────────────────────────────────────────────────────
export const createCanvasSchema = z.object({
  name:     z.string().trim().min(1, 'Canvas name is required'),
  width:    z.number().positive().default(1200),
  height:   z.number().positive().default(700),
  elements: z.array(elementSchema).default([]),
});

// PUT allows partial update — only name is required when the key is present
export const updateCanvasSchema = z.object({
  name:     z.string().trim().min(1).optional(),
  width:    z.number().positive().optional(),
  height:   z.number().positive().optional(),
  elements: z.array(elementSchema).optional(),
});
