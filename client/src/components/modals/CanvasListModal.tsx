import { useEffect, useState } from 'react';
import { canvasApi } from '../../api/canvasApi';
import type { CanvasListItem } from '../../types/canvas';
import { Spinner } from '../ui/Spinner';
import styles from './Modal.module.css';
import listStyles from './CanvasListModal.module.css';

interface Props {
  onClose: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

export function CanvasListModal({ onClose, onOpen, onDelete }: Props) {
  const [canvases, setCanvases] = useState<CanvasListItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    canvasApi.list()
      .then((r) => setCanvases(r.data))
      .catch(() => setError('Failed to load canvases'))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setDeleting(id);
    try {
      await canvasApi.remove(id);
      setCanvases((prev) => prev.filter((c) => c._id !== id));
      onDelete(id);
    } catch {
      setError('Failed to delete canvas');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.title}>Open Canvas</h2>

        {loading && <div className={listStyles.center}><Spinner /></div>}
        {error   && <p className={listStyles.error}>{error}</p>}

        {!loading && !error && canvases.length === 0 && (
          <p className={listStyles.empty}>No saved canvases yet.</p>
        )}

        <ul className={listStyles.list}>
          {canvases.map((c) => (
            <li key={c._id} className={listStyles.item}>
              <button
                className={listStyles.nameBtn}
                onClick={() => { onOpen(c._id); onClose(); }}
              >
                <span className={listStyles.name}>{c.name}</span>
                <span className={listStyles.date}>
                  {new Date(c.updatedAt).toLocaleDateString()}
                </span>
              </button>
              <button
                className={listStyles.deleteBtn}
                onClick={() => handleDelete(c._id, c.name)}
                disabled={deleting === c._id}
                title="Delete"
              >
                {deleting === c._id ? '…' : '🗑'}
              </button>
            </li>
          ))}
        </ul>

        <div className={styles.actions}>
          <button className={styles.btnSecondary} onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
