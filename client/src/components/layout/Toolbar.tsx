import { nanoid } from 'nanoid';
import Konva from 'konva';
import { useCanvasStore } from '../../store/useCanvasStore';
import { getStageInstance } from '../canvas/stageRef';
import styles from './Toolbar.module.css';

export function Toolbar() {
  const addElement    = useCanvasStore((s) => s.addElement);
  const deleteElement = useCanvasStore((s) => s.deleteElement);
  const selectedId    = useCanvasStore((s) => s.selectedId);
  const canvasWidth   = useCanvasStore((s) => s.canvasWidth);
  const canvasHeight  = useCanvasStore((s) => s.canvasHeight);
  const undo          = useCanvasStore((s) => s.undo);
  const redo          = useCanvasStore((s) => s.redo);
  const past          = useCanvasStore((s) => s.past);
  const future        = useCanvasStore((s) => s.future);

  const cx = canvasWidth  / 2;
  const cy = canvasHeight / 2;

  const addRect = () =>
    addElement({
      id: nanoid(), type: 'rect',
      x: cx - 60, y: cy - 40,
      width: 120, height: 80,
      rotation: 0, fill: '#3b82f6',
    });

  const addCircle = () =>
    addElement({
      id: nanoid(), type: 'circle',
      x: cx, y: cy,
      radius: 50,
      rotation: 0, fill: '#8b5cf6',
    });

  const addText = () =>
    addElement({
      id: nanoid(), type: 'text',
      x: cx - 60, y: cy - 10,
      width: 120, fontSize: 20,
      text: 'Text',
      rotation: 0, fill: '#1e293b',
    });

  const handleDelete = () => {
    if (selectedId) deleteElement(selectedId);
  };

  /** Export the Konva stage as PNG with a white background */
  const handleExport = () => {
    const stage = getStageInstance();
    if (!stage) return;

    // Save stage scale and position
    const oldScaleX = stage.scaleX();
    const oldScaleY = stage.scaleY();
    const oldX = stage.x();
    const oldY = stage.y();

    // Detach Transformer
    const tr = stage.findOne('Transformer') as Konva.Transformer | undefined;
    const oldNodes = tr ? tr.nodes() : [];
    if (tr) tr.nodes([]);

    // Create a temporary white background layer
    const bgLayer = new Konva.Layer();
    const bgRect = new Konva.Rect({
      x: 0,
      y: 0,
      width: stage.width(),
      height: stage.height(),
      fill: '#ffffff',
    });
    bgLayer.add(bgRect);
    stage.add(bgLayer);
    bgLayer.moveToBottom();
    bgLayer.draw();

    let dataUrl = '';
    try {
      // Reset scale to 1 and position to 0,0
      stage.scale({ x: 1, y: 1 });
      stage.position({ x: 0, y: 0 });
      stage.batchDraw();

      // Export with 2x pixel ratio
      dataUrl = stage.toDataURL({ pixelRatio: 2 });
    } finally {
      // Always restore stage scale, position, transformer, and remove temp layer
      bgLayer.destroy();
      stage.scale({ x: oldScaleX, y: oldScaleY });
      stage.position({ x: oldX, y: oldY });
      if (tr) tr.nodes(oldNodes);
      stage.batchDraw();
    }

    if (!dataUrl) return;

    // Download as <canvasName>.png
    const canvasName = useCanvasStore.getState().canvasName || 'canvas';
    const link = document.createElement('a');
    link.download = `${canvasName}.png`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <aside className={styles.toolbar}>
      {/* ── Add shapes ───────────────────────── */}
      <button className={styles.btn} onClick={addRect}   title="Add Rectangle">
        <span className={styles.icon}>▭</span>
        <span className={styles.label}>Rect</span>
      </button>
      <button className={styles.btn} onClick={addCircle} title="Add Circle">
        <span className={styles.icon}>◯</span>
        <span className={styles.label}>Circle</span>
      </button>
      <button className={styles.btn} onClick={addText}   title="Add Text">
        <span className={styles.icon}>T</span>
        <span className={styles.label}>Text</span>
      </button>

      <div className={styles.divider} />

      {/* ── Undo / Redo ──────────────────────── */}
      <button
        className={styles.btn}
        onClick={undo}
        disabled={past.length === 0}
        title="Undo (Ctrl+Z)"
      >
        <span className={styles.icon}>↩</span>
        <span className={styles.label}>Undo</span>
      </button>
      <button
        className={styles.btn}
        onClick={redo}
        disabled={future.length === 0}
        title="Redo (Ctrl+Shift+Z)"
      >
        <span className={styles.icon}>↪</span>
        <span className={styles.label}>Redo</span>
      </button>

      <div className={styles.divider} />

      {/* ── Delete ───────────────────────────── */}
      <button
        className={`${styles.btn} ${styles.danger}`}
        onClick={handleDelete}
        disabled={!selectedId}
        title="Delete selected (Del)"
      >
        <span className={styles.icon}>🗑</span>
        <span className={styles.label}>Delete</span>
      </button>

      <div className={styles.divider} />

      {/* ── Export PNG ───────────────────────── */}
      <button
        className={styles.btn}
        onClick={handleExport}
        title="Export as PNG"
      >
        <span className={styles.icon}>↓</span>
        <span className={styles.label}>PNG</span>
      </button>
    </aside>
  );
}
