// Shared TypeScript interfaces used across the client.
// These mirror the server's Mongoose schema closely.

export type ElementType = 'rect' | 'circle' | 'text';

export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  rotation: number;
  fill: string;
  text?: string;
  fontSize?: number;
}

/** Lightweight canvas list item (from GET /api/canvases) */
export interface CanvasListItem {
  _id: string;
  name: string;
  updatedAt: string;
}

/** Full canvas document (from GET /api/canvases/:id and POST/PUT responses) */
export interface CanvasDoc {
  _id: string;
  name: string;
  width: number;
  height: number;
  elements: CanvasElement[];
  createdAt: string;
  updatedAt: string;
}
