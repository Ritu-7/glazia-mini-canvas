import { useState } from 'react';
import styles from './Modal.module.css';

interface Props {
  onClose: () => void;
  onCreate: (name: string) => void;
}

export function NewCanvasModal({ onClose, onCreate }: Props) {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed) onCreate(trimmed);
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.title}>New Canvas</h2>
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.label}>
            Canvas name
            <input
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Landing Page Mockup"
              className={styles.input}
            />
          </label>
          <div className={styles.actions}>
            <button type="button" className={styles.btnSecondary} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.btnPrimary} disabled={!name.trim()}>
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
