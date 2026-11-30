import { useState, useEffect, useRef } from 'react';
import { useCanvasStore } from '../../store/useCanvasStore';
import { canvasApi } from '../../api/canvasApi';
import { useToast } from '../ui/Toast';
import { NewCanvasModal } from '../modals/NewCanvasModal';
import { CanvasListModal } from '../modals/CanvasListModal';
import { Spinner } from '../ui/Spinner';
import styles from './TopBar.module.css';

export function TopBar() {
  const canvasId     = useCanvasStore((s) => s.canvasId);
  const canvasName   = useCanvasStore((s) => s.canvasName);
  const isDirty      = useCanvasStore((s) => s.isDirty);
  const elements     = useCanvasStore((s) => s.elements);
  const snapToGrid   = useCanvasStore((s) => s.snapToGrid);
  const setSnapToGrid= useCanvasStore((s) => s.setSnapToGrid);
  const zoom         = useCanvasStore((s) => s.zoom);
  const setZoom      = useCanvasStore((s) => s.setZoom);
  const resetView    = useCanvasStore((s) => s.resetView);
  const { newCanvas, loadCanvas, setCanvasName, markSaved } = useCanvasStore();

  const { showToast } = useToast();

  const [saving,        setSaving]       = useState(false);
  const [autoSavedMsg,  setAutoSavedMsg] = useState<string | null>(null);
  const [showNewModal,  setShowNewModal] = useState(false);
  const [showOpenModal, setShowOpenModal]= useState(false);
  const [editingName,   setEditingName]  = useState(false);
  const [nameInput,     setNameInput]    = useState('');

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef   = useRef(false);

  // ── Save function ────────────────────────────────────────────────────────
  const handleSave = async (silent = false) => {
    if (saving) {
      // If save is already in-flight, mark pending so it saves afterwards
      pendingSaveRef.current = true;
      return;
    }
    setSaving(true);
    pendingSaveRef.current = false;
    let ok = false;

    // Snapshot version and payload from getState() at the moment save starts
    const state = useCanvasStore.getState();
    const savedVersion = state.version;
    const currentId = state.canvasId;
    const payload = {
      name:     state.canvasName,
      width:    state.canvasWidth,
      height:   state.canvasHeight,
      elements: state.elements,
    };

    try {
      if (currentId) {
        const { data } = await canvasApi.update(currentId, payload);
        markSaved(data._id, savedVersion);
      } else {
        const { data } = await canvasApi.create(payload);
        markSaved(data._id, savedVersion);
      }
      ok = true;
      if (silent) {
        setAutoSavedMsg('Auto-saved');
        setTimeout(() => setAutoSavedMsg(null), 3000);
      } else {
        showToast('Canvas saved!', 'success');
      }
    } catch {
      if (silent) {
        setAutoSavedMsg('Auto-save failed');
        setTimeout(() => setAutoSavedMsg(null), 3000);
      } else {
        showToast('Save failed. Check your connection.', 'error');
      }
    } finally {
      setSaving(false);
      // Reschedule only if save succeeded AND edits arrived during the request
      if (ok) {
        const latestState = useCanvasStore.getState();
        if ((pendingSaveRef.current || latestState.isDirty) && latestState.canvasId) {
          if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
          autoSaveTimerRef.current = setTimeout(() => { void handleSave(true); }, 2500);
        }
      }
    }
  };

  // ── Debounced Auto-Save (only for already saved canvases) ──────────────────
  useEffect(() => {
    if (!canvasId || !isDirty) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      handleSave(true);
    }, 2500);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [canvasId, isDirty, elements, canvasName]);

  // ── Open existing canvas ──────────────────────────────────────────────────
  const handleOpen = async (id: string) => {
    try {
      const { data } = await canvasApi.get(id);
      loadCanvas(data);
      showToast(`Opened "${data.name}"`, 'success');
    } catch {
      showToast('Failed to load canvas', 'error');
    }
  };

  // ── Inline name editing ───────────────────────────────────────────────────
  const startEditName = () => {
    setNameInput(canvasName);
    setEditingName(true);
  };
  const commitName = () => {
    const t = nameInput.trim();
    if (t) setCanvasName(t);
    setEditingName(false);
  };

  return (
    <>
      <header className={styles.topbar}>
        {/* Left group: New + Open + Grid Toggle */}
        <div className={styles.group}>
          <button className={styles.btnOutline} onClick={() => setShowNewModal(true)}>+ New</button>
          <button className={styles.btnOutline} onClick={() => setShowOpenModal(true)}>Open</button>
          <button
            className={`${styles.btnOutline} ${snapToGrid ? styles.btnActive : ''}`}
            onClick={() => setSnapToGrid(!snapToGrid)}
            title="Toggle Grid & Snapping"
          >
            Grid {snapToGrid ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Centre: canvas name (editable) + dirty / auto-saved indicator */}
        <div className={styles.nameWrap}>
          {editingName ? (
            <input
              autoFocus
              className={styles.nameInput}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => { if (e.key === 'Enter') commitName(); if (e.key === 'Escape') setEditingName(false); }}
            />
          ) : (
            <button className={styles.nameBtn} onClick={startEditName} title="Click to rename">
              {canvasName}
            </button>
          )}
          {isDirty && !autoSavedMsg && <span className={styles.dirty} title="Unsaved changes">●</span>}
          {autoSavedMsg && <span className={styles.statusText}>{autoSavedMsg}</span>}
        </div>

        {/* Right group: Zoom controls + Save */}
        <div className={styles.group}>
          <div className={styles.zoomGroup}>
            <button className={styles.zoomBtn} onClick={() => setZoom(zoom - 0.1)} title="Zoom Out">−</button>
            <span className={styles.zoomVal} onClick={resetView} title="Click to reset zoom (100%)">
              {Math.round(zoom * 100)}%
            </span>
            <button className={styles.zoomBtn} onClick={() => setZoom(zoom + 0.1)} title="Zoom In">+</button>
          </div>

          <button
            className={`${styles.btnPrimary} ${saving ? styles.saving : ''}`}
            onClick={() => handleSave(false)}
            disabled={saving || (canvasId !== null && !isDirty)}
          >
            {saving ? <Spinner /> : 'Save'}
          </button>
        </div>
      </header>

      {showNewModal && (
        <NewCanvasModal
          onClose={() => setShowNewModal(false)}
          onCreate={(name) => { newCanvas(name); setShowNewModal(false); showToast(`Created "${name}"`, 'info'); }}
        />
      )}
      {showOpenModal && (
        <CanvasListModal
          onClose={() => setShowOpenModal(false)}
          onOpen={handleOpen}
          onDelete={(id) => { if (canvasId === id) newCanvas('Untitled Canvas'); }}
        />
      )}
    </>
  );
}
