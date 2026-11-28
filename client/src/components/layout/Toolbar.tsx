import { nanoid } from 'nanoid';
import { useCanvasStore } from '../../store/useCanvasStore';
import styles from './Toolbar.module.css';

const ICON = {
  rect:   '▭',
  circle: '◯',
  text:   'T',
  delete: '🗑',
};

export function Toolbar() {
  const addElement   = useCanvasStore((s) => s.addElement);
  const deleteElement = useCanvasStore((s) => s.deleteElement);
  const selectedId   = useCanvasStore((s) => s.selectedId);
  const canvasWidth  = useCanvasStore((s) => s.canvasWidth);
  const canvasHeight = useCanvasStore((s) => s.canvasHeight);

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
      text: 'Double-click to edit',
      rotation: 0, fill: '#1e293b',
    });

  const handleDelete = () => {
    if (selectedId) deleteElement(selectedId);
  };

  return (
    <aside className={styles.toolbar}>
      <button className={styles.btn} onClick={addRect}    title="Add Rectangle">
        <span className={styles.icon}>{ICON.rect}</span>
        <span className={styles.label}>Rect</span>
      </button>
      <button className={styles.btn} onClick={addCircle}  title="Add Circle">
        <span className={styles.icon}>{ICON.circle}</span>
        <span className={styles.label}>Circle</span>
      </button>
      <button className={styles.btn} onClick={addText}    title="Add Text">
        <span className={styles.icon}>{ICON.text}</span>
        <span className={styles.label}>Text</span>
      </button>

      <div className={styles.divider} />

      <button
        className={`${styles.btn} ${styles.danger}`}
        onClick={handleDelete}
        disabled={!selectedId}
        title="Delete selected (Del)"
      >
        <span className={styles.icon}>{ICON.delete}</span>
        <span className={styles.label}>Delete</span>
      </button>
    </aside>
  );
}
