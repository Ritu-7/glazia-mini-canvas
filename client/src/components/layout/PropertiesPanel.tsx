import { useCanvasStore } from '../../store/useCanvasStore';
import type { CanvasElement } from '../../types/canvas';
import styles from './PropertiesPanel.module.css';

/** Controlled numeric input that calls onChange only on valid numbers */
function NumInput({
  label, value, onChange, min,
}: {
  label: string;
  value: number | undefined;
  onChange: (n: number) => void;
  min?: number;
}) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <input
        type="number"
        value={value ?? ''}
        min={min}
        onChange={(e) => {
          const n = parseFloat(e.target.value);
          if (!isNaN(n)) onChange(n);
        }}
      />
    </label>
  );
}

export function PropertiesPanel() {
  const selectedId   = useCanvasStore((s) => s.selectedId);
  const elements     = useCanvasStore((s) => s.elements);
  const updateElement = useCanvasStore((s) => s.updateElement);

  const el: CanvasElement | undefined = elements.find((e) => e.id === selectedId);

  const patch = (p: Partial<CanvasElement>) => {
    if (el) updateElement(el.id, p);
  };

  if (!el) {
    return (
      <aside className={styles.panel}>
        <div className={styles.empty}>
          Select an element to edit its properties
        </div>
      </aside>
    );
  }

  return (
    <aside className={styles.panel}>
      <h3 className={styles.heading}>
        {el.type === 'rect' ? 'Rectangle' : el.type === 'circle' ? 'Circle' : 'Text'}
      </h3>

      {/* ── Common props ─────────────────────── */}
      <section className={styles.section}>
        <span className={styles.sectionLabel}>Position</span>
        <div className={styles.row}>
          <NumInput label="X" value={Math.round(el.x)} onChange={(v) => patch({ x: v })} />
          <NumInput label="Y" value={Math.round(el.y)} onChange={(v) => patch({ y: v })} />
        </div>
        <NumInput label="Rotation °" value={Math.round(el.rotation)} onChange={(v) => patch({ rotation: v })} />
      </section>

      <section className={styles.section}>
        <span className={styles.sectionLabel}>Appearance</span>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Fill</span>
          <div className={styles.colorRow}>
            <input
              type="color"
              value={el.fill}
              onChange={(e) => patch({ fill: e.target.value })}
              className={styles.colorPicker}
            />
            <span className={styles.colorHex}>{el.fill}</span>
          </div>
        </label>
      </section>

      {/* ── Rect-specific ─────────────────────── */}
      {el.type === 'rect' && (
        <section className={styles.section}>
          <span className={styles.sectionLabel}>Size</span>
          <div className={styles.row}>
            <NumInput label="W" value={el.width}  min={5} onChange={(v) => patch({ width: v })} />
            <NumInput label="H" value={el.height} min={5} onChange={(v) => patch({ height: v })} />
          </div>
        </section>
      )}

      {/* ── Circle-specific ───────────────────── */}
      {el.type === 'circle' && (
        <section className={styles.section}>
          <span className={styles.sectionLabel}>Size</span>
          <NumInput label="Radius" value={el.radius} min={5} onChange={(v) => patch({ radius: v })} />
        </section>
      )}

      {/* ── Text-specific ─────────────────────── */}
      {el.type === 'text' && (
        <section className={styles.section}>
          <span className={styles.sectionLabel}>Text</span>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Content</span>
            <textarea
              className={styles.textarea}
              value={el.text ?? ''}
              rows={3}
              onChange={(e) => patch({ text: e.target.value })}
            />
          </label>
          <NumInput label="Font size" value={el.fontSize} min={8} onChange={(v) => patch({ fontSize: v })} />
          <NumInput label="Width"     value={el.width}    min={20} onChange={(v) => patch({ width: v })} />
        </section>
      )}
    </aside>
  );
}
