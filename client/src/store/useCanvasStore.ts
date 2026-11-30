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

  // Version counter — incremented on every mutation that sets isDirty.
  // Used by markSaved to avoid clearing isDirty for edits made during a
  // concurrent in-flight save request.
  version: number;

  // ── Grid & Snapping ──────────────────────────────────────────────────────
  snapToGrid: boolean;
  gridSize:   number;
  setSnapToGrid: (enabled: boolean) => void;

  // ── Zoom & Pan ───────────────────────────────────────────────────────────
  zoom: number;
  pan:  { x: number; y: number };
  setZoom:   (zoom: number) => void;
  setPan:    (pan: { x: number; y: number }) => void;
  resetView: () => void;

  // ── Undo / Redo history ──────────────────────────────────────────────────
  // Each entry is a full snapshot of the elements array at a point in time.
  // We keep at most MAX_HISTORY entries to cap memory usage.
  past:   CanvasElement[][];  // older states, most recent at the end
  future: CanvasElement[][];  // states undone, most recent at the end

  // ── Element actions ──────────────────────────────────────────────────────
  addElement:    (el: CanvasElement) => void;
  updateElement: (id: string, patch: Partial<CanvasElement>, forceSnapshot?: boolean) => void;
  deleteElement: (id: string) => void;
  setSelectedId: (id: string | null) => void;
  bringForward:  (id: string) => void;
  sendBackward:  (id: string) => void;
  bringToFront:  (id: string) => void;
  sendToBack:    (id: string) => void;

  // ── Undo / Redo ──────────────────────────────────────────────────────────
  undo: () => void;
  redo: () => void;

  // ── Canvas management actions ────────────────────────────────────────────
  newCanvas:     (name: string, width?: number, height?: number) => void;
  loadCanvas:    (doc: CanvasDoc) => void;
  setCanvasName: (name: string) => void;
  markSaved:     (id: string, savedVersion: number) => void;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const DEFAULT_WIDTH  = 1200;
const DEFAULT_HEIGHT = 700;
const MAX_HISTORY    = 50;

// ── Helper: push a snapshot to history, capping at MAX_HISTORY ────────────────
function pushHistory(past: CanvasElement[][], snapshot: CanvasElement[]): CanvasElement[][] {
  const next = [...past, snapshot];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

// ── Coalescing metadata for rapid edits ──────────────────────────────────────
let lastEdit: {
  id: string;
  keys: string;
  timestamp: number;
} | null = null;

// ── Store ─────────────────────────────────────────────────────────────────────
export const useCanvasStore = create<CanvasState>((set, get) => ({
  canvasId:     null,
  canvasName:   'Untitled Canvas',
  canvasWidth:  DEFAULT_WIDTH,
  canvasHeight: DEFAULT_HEIGHT,
  elements:     [],
  selectedId:   null,
  isDirty:      false,
  version:      0,
  snapToGrid:   false,
  gridSize:     20,
  zoom:         1,
  pan:          { x: 0, y: 0 },
  past:         [],
  future:       [],

  setSnapToGrid: (enabled) => set({ snapToGrid: enabled }),
  setZoom:       (zoom) => set({ zoom: Math.min(3, Math.max(0.2, zoom)) }),
  setPan:        (pan) => set({ pan }),
  resetView:     () => set({ zoom: 1, pan: { x: 0, y: 0 } }),

  // ── Element actions ────────────────────────────────────────────────────────

  addElement: (el) => {
    lastEdit = null;
    set((s) => ({
      past:     pushHistory(s.past, s.elements), // snapshot before mutation
      future:   [],                              // new action clears redo stack
      elements: [...s.elements, el],
      isDirty:  true,
      version:  s.version + 1,
    }));
  },

  updateElement: (id, patch, forceSnapshot = false) => {
    const patchKeys = Object.keys(patch).sort().join(',');
    const now = Date.now();
    const canCoalesce =
      !forceSnapshot &&
      lastEdit !== null &&
      lastEdit.id === id &&
      lastEdit.keys === patchKeys &&
      now - lastEdit.timestamp < 500;

    lastEdit = forceSnapshot ? null : { id, keys: patchKeys, timestamp: now };

    set((s) => ({
      past:     canCoalesce ? s.past : pushHistory(s.past, s.elements),
      future:   [],
      elements: s.elements.map((el) =>
        el.id === id ? { ...el, ...patch } : el
      ),
      isDirty: true,
      version: s.version + 1,
    }));
  },

  deleteElement: (id) => {
    lastEdit = null;
    set((s) => ({
      past:       pushHistory(s.past, s.elements),
      future:     [],
      elements:   s.elements.filter((el) => el.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
      isDirty:    true,
      version:    s.version + 1,
    }));
  },

  setSelectedId: (id) => set({ selectedId: id }),

  bringForward: (id) => {
    lastEdit = null;
    return set((s) => {
      const idx = s.elements.findIndex((el) => el.id === id);
      if (idx === -1 || idx >= s.elements.length - 1) return s;
      const newElements = [...s.elements];
      const temp = newElements[idx];
      newElements[idx] = newElements[idx + 1];
      newElements[idx + 1] = temp;
      return {
        past: pushHistory(s.past, s.elements),
        future: [],
        elements: newElements,
        isDirty: true,
        version: s.version + 1,
      };
    });
  },

  sendBackward: (id) => {
    lastEdit = null;
    return set((s) => {
      const idx = s.elements.findIndex((el) => el.id === id);
      if (idx <= 0) return s;
      const newElements = [...s.elements];
      const temp = newElements[idx];
      newElements[idx] = newElements[idx - 1];
      newElements[idx - 1] = temp;
      return {
        past: pushHistory(s.past, s.elements),
        future: [],
        elements: newElements,
        isDirty: true,
        version: s.version + 1,
      };
    });
  },

  bringToFront: (id) => {
    lastEdit = null;
    return set((s) => {
      const idx = s.elements.findIndex((el) => el.id === id);
      if (idx === -1 || idx === s.elements.length - 1) return s;
      const target = s.elements[idx];
      const remaining = s.elements.filter((el) => el.id !== id);
      return {
        past: pushHistory(s.past, s.elements),
        future: [],
        elements: [...remaining, target],
        isDirty: true,
        version: s.version + 1,
      };
    });
  },

  sendToBack: (id) => {
    lastEdit = null;
    return set((s) => {
      const idx = s.elements.findIndex((el) => el.id === id);
      if (idx <= 0) return s;
      const target = s.elements[idx];
      const remaining = s.elements.filter((el) => el.id !== id);
      return {
        past: pushHistory(s.past, s.elements),
        future: [],
        elements: [target, ...remaining],
        isDirty: true,
        version: s.version + 1,
      };
    });
  },

  // ── Undo / Redo ────────────────────────────────────────────────────────────

  undo: () => {
    lastEdit = null;
    const { past, elements, future, selectedId } = get();
    if (past.length === 0) return;

    const previous  = past[past.length - 1]; // last snapshot
    const newPast   = past.slice(0, past.length - 1);
    const newFuture = [elements, ...future];  // push current to redo stack
    const newSelectedId = selectedId && previous.some((el) => el.id === selectedId) ? selectedId : null;

    set((s) => ({
      past:       newPast,
      future:     newFuture,
      elements:   previous,
      selectedId: newSelectedId,
      isDirty:    true,
      version:    s.version + 1,
    }));
  },

  redo: () => {
    lastEdit = null;
    const { past, elements, future, selectedId } = get();
    if (future.length === 0) return;

    const next      = future[0];
    const newFuture = future.slice(1);
    const newPast   = pushHistory(past, elements);
    const newSelectedId = selectedId && next.some((el) => el.id === selectedId) ? selectedId : null;

    set((s) => ({
      past:       newPast,
      future:     newFuture,
      elements:   next,
      selectedId: newSelectedId,
      isDirty:    true,
      version:    s.version + 1,
    }));
  },

  // ── Canvas management ──────────────────────────────────────────────────────

  newCanvas: (name, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT) => {
    lastEdit = null;
    return set({
      canvasId:     null,
      canvasName:   name,
      canvasWidth:  width,
      canvasHeight: height,
      elements:     [],
      selectedId:   null,
      isDirty:      false,
      version:      0,
      zoom:         1,
      pan:          { x: 0, y: 0 },
      past:         [],
      future:       [],
    });
  },

  /**
   * Load a full canvas document from the API into the store.
   * Clears history so undo can't reach the previous session's state.
   */
  loadCanvas: (doc) => {
    lastEdit = null;
    return set({
      canvasId:     doc._id,
      canvasName:   doc.name,
      canvasWidth:  doc.width,
      canvasHeight: doc.height,
      elements:     doc.elements,
      selectedId:   null,
      isDirty:      false,
      version:      0,
      zoom:         1,
      pan:          { x: 0, y: 0 },
      past:         [],
      future:       [],
    });
  },

  setCanvasName: (name) => set((s) => ({ canvasName: name, isDirty: true, version: s.version + 1 })),

  /**
   * Called after a successful save.
   * Always stores the new canvasId.
   * Only clears isDirty if the store version matches the version that was
   * in-flight when the save request started — this prevents clobbering edits
   * the user made while the request was in-flight.
   */
  markSaved: (id, savedVersion) =>
    set((s) => ({
      canvasId: id,
      isDirty:  s.version === savedVersion ? false : s.isDirty,
    })),
}));
