import { useState } from 'react';
import { useCanvasStore } from '../../store/useCanvasStore';
import { canvasApi } from '../../api/canvasApi';
import { useToast } from '../ui/Toast';
import { NewCanvasModal } from '../modals/NewCanvasModal';
import { CanvasListModal } from '../modals/CanvasListModal';
import { Spinner } from '../ui/Spinner';
import styles from './TopBar.module.css';

export function TopBar() {
  const canvasId   = useCanvasStore((s) => s.canvasId);
  const canvasName = useCanvasStore((s) => s.canvasName);
  const isDirty    = useCanvasStore((s) => s.isDirty);
  const elements   = useCanvasStore((s) => s.elements);
  const canvasWidth  = useCanvasStore((s) => s.canvasWidth);
  const canvasHeight = useCanvasStore((s) => s.canvasHeight);
  const { newCanvas, loadCanvas, setCanvasName, markSaved } = useCanvasStore();

  const { showToast } = useToast();

  const [saving,       setSaving]       = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [editingName,  setEditingName]  = useState(false);
  const [nameInput,    setNameInput]    = useState('');

  // ── Save ─────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const payload = { name: canvasName, width: canvasWidth, height: canvasHeight, elements };

      if (canvasId) {
        const { data } = await canvasApi.update(canvasId, payload);
        markSaved(data._id);
      } else {
        const { data } = await canvasApi.create({ name: canvasName, width: canvasWidth, height: canvasHeight });
        // Create stores name & dimensions; now save elements via PUT
        const { data: full } = await canvasApi.update(data._id, payload);
        markSaved(full._id);
      }
      showToast('Canvas saved!', 'success');
    } catch {
      showToast('Save failed. Check your connection.', 'error');
    } finally {
      setSaving(false);
    }
  };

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
        {/* Left group: New + Open */}
        <div className={styles.group}>
          <button className={styles.btnOutline} onClick={() => setShowNewModal(true)}>+ New</button>
          <button className={styles.btnOutline} onClick={() => setShowOpenModal(true)}>Open</button>
        </div>

        {/* Centre: canvas name (editable) + dirty indicator */}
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
          {isDirty && <span className={styles.dirty} title="Unsaved changes">●</span>}
        </div>

        {/* Right group: Save */}
        <div className={styles.group}>
          <button
            className={`${styles.btnPrimary} ${saving ? styles.saving : ''}`}
            onClick={handleSave}
            disabled={saving || !isDirty}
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
