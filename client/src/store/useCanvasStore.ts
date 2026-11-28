import { create } from 'zustand';
import type { CanvasElement, CanvasDoc } from '../types/canvas';

// ── Store shape ───────────────────────────────────────────────────────────────
interface CanvasState {
  // Canvas metadata
  canvasId: string | null;
  canvasName: string;
  canvasWidth: number;
  canvasHeight: number;

  // Elements — single source of truth for both Konva and PropertiesPanel
  elements: CanvasElement[];
  selectedId: string | null;

  // Dirty flag: true whenever elements/name changed since last save
  isDirty: boolean;

  // ── Element actions ──────────────────────────────────────────────────────
  addElement: (el: CanvasElement) => void;
  updateElement: (id: string, patch: Partial<CanvasElement>) => void;
  deleteElement: (id: string) => void;
  setSelectedId: (id: string | null) => void;

  // ── Canvas management actions ────────────────────────────────────────────
  newCanvas: (name: string, width?: number, height?: number) => void;
  loadCanvas: (doc: CanvasDoc) => void;
  setCanvasName: (name: string) => void;
  markSaved: (id: string) => void;   // called after successful PUT/POST
}

// ── Default canvas dimensions ─────────────────────────────────────────────────
const DEFAULT_WIDTH = 1200;
const DEFAULT_HEIGHT = 700;

// ── Store ─────────────────────────────────────────────────────────────────────
export const useCanvasStore = create<CanvasState>((set) => ({
  canvasId:     null,
  canvasName:   'Untitled Canvas',
  canvasWidth:  DEFAULT_WIDTH,
  canvasHeight: DEFAULT_HEIGHT,
  elements:     [],
  selectedId:   null,
  isDirty:      false,

  // ── Element actions ────────────────────────────────────────────────────────
  addElement: (el) =>
    set((s) => ({ elements: [...s.elements, el], isDirty: true })),

  updateElement: (id, patch) =>
    set((s) => ({
      elements: s.elements.map((el) =>
        el.id === id ? { ...el, ...patch } : el
      ),
      isDirty: true,
    })),

  deleteElement: (id) =>
    set((s) => ({
      elements:   s.elements.filter((el) => el.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
      isDirty:    true,
    })),

  setSelectedId: (id) => set({ selectedId: id }),

  // ── Canvas management actions ──────────────────────────────────────────────
  newCanvas: (name, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT) =>
    set({
      canvasId:     null,
      canvasName:   name,
      canvasWidth:  width,
      canvasHeight: height,
      elements:     [],
      selectedId:   null,
      isDirty:      false,
    }),

  /**
   * Load a canvas document from the API into the store.
   * Called when the user opens an existing canvas.
   */
  loadCanvas: (doc) =>
    set({
      canvasId:     doc._id,
      canvasName:   doc.name,
      canvasWidth:  doc.width,
      canvasHeight: doc.height,
      elements:     doc.elements,
      selectedId:   null,
      isDirty:      false,
    }),

  setCanvasName: (name) => set({ canvasName: name, isDirty: true }),

  /** Called after a successful save — clears dirty flag and stores the id */
  markSaved: (id) => set({ canvasId: id, isDirty: false }),
}));
