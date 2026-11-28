import { Schema, model, Document, Types } from 'mongoose';

// ── Element sub-document interface ───────────────────────────────────────────
export interface IElement {
  id: string;                            // nanoid — stable client-side id
  type: 'rect' | 'circle' | 'text';
  x: number;
  y: number;
  width?: number;                        // rect, text
  height?: number;                       // rect, text
  radius?: number;                       // circle
  rotation: number;
  fill: string;
  text?: string;                         // text type
  fontSize?: number;                     // text type
}

// ── Canvas document interface ─────────────────────────────────────────────────
export interface ICanvas extends Document {
  _id: Types.ObjectId;
  name: string;
  width: number;
  height: number;
  elements: IElement[];
  createdAt: Date;
  updatedAt: Date;
}

// ── Element sub-schema ────────────────────────────────────────────────────────
const elementSchema = new Schema<IElement>(
  {
    id:       { type: String, required: true },
    type:     { type: String, enum: ['rect', 'circle', 'text'], required: true },
    x:        { type: Number, required: true },
    y:        { type: Number, required: true },
    width:    { type: Number },
    height:   { type: Number },
    radius:   { type: Number },
    rotation: { type: Number, default: 0 },
    fill:     { type: String, required: true, default: '#3b82f6' },
    text:     { type: String },
    fontSize: { type: Number },
  },
  { _id: false } // use our own nanoid `id`, skip Mongo sub-doc _id
);

// ── Canvas schema ─────────────────────────────────────────────────────────────
const canvasSchema = new Schema<ICanvas>(
  {
    name:     { type: String, required: true, trim: true },
    width:    { type: Number, default: 1200 },
    height:   { type: Number, default: 700 },
    elements: { type: [elementSchema], default: [] },
  },
  { timestamps: true }
);

export const Canvas = model<ICanvas>('Canvas', canvasSchema);
