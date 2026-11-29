import axios from 'axios';
import type { CanvasDoc, CanvasListItem, CanvasElement } from '../types/canvas';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

export const canvasApi = {
  /** POST /canvases — create a new canvas */
  create: (data: { name: string; width?: number; height?: number; elements?: CanvasElement[] }) =>
    api.post<CanvasDoc>('/canvases', data),

  /** GET /canvases — lightweight list */
  list: () => api.get<CanvasListItem[]>('/canvases'),

  /** GET /canvases/:id — full document */
  get: (id: string) => api.get<CanvasDoc>(`/canvases/${id}`),

  /** PUT /canvases/:id — save elements + metadata */
  update: (id: string, data: Partial<Omit<CanvasDoc, '_id' | 'createdAt' | 'updatedAt'>>) =>
    api.put<CanvasDoc>(`/canvases/${id}`, data),

  /** DELETE /canvases/:id */
  remove: (id: string) => api.delete(`/canvases/${id}`),
};
