import { useRef } from 'react';
import { Rect } from 'react-konva';
import Konva from 'konva';
import type { CanvasElement } from '../../types/canvas';
import { useCanvasStore } from '../../store/useCanvasStore';
import { snap } from '../../utils/snap';

interface Props {
  element: CanvasElement;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<CanvasElement>) => void;
}

export function RectElement({ element, isSelected, onSelect, onChange }: Props) {
  const shapeRef = useRef<Konva.Rect>(null);
  const snapToGrid = useCanvasStore((s) => s.snapToGrid);
  const gridSize   = useCanvasStore((s) => s.gridSize);

  return (
    <Rect
      ref={shapeRef}
      id={element.id}
      x={element.x}
      y={element.y}
      width={element.width ?? 100}
      height={element.height ?? 60}
      fill={element.fill}
      rotation={element.rotation}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      // After dragging: persist new x/y to store (with optional grid snapping)
      onDragEnd={(e) => {
        onChange({
          x: snap(e.target.x(), gridSize, snapToGrid),
          y: snap(e.target.y(), gridSize, snapToGrid),
        });
      }}
      /**
       * onTransformEnd: Konva Transformer modifies scaleX/scaleY on the node.
       * We must convert scale back to real width/height and reset scale to 1
       * so the stored data stays clean (no accumulated scale drift).
       */
      onTransformEnd={() => {
        const node = shapeRef.current!;
        const rawW = node.width() * node.scaleX();
        const rawH = node.height() * node.scaleY();
        onChange({
          x:        snap(node.x(), gridSize, snapToGrid),
          y:        snap(node.y(), gridSize, snapToGrid),
          width:    Math.max(5, snap(rawW, gridSize, snapToGrid)),
          height:   Math.max(5, snap(rawH, gridSize, snapToGrid)),
          rotation: node.rotation(),
        });
        // Reset scale to 1 — the shape now reflects true width/height
        node.scaleX(1);
        node.scaleY(1);
      }}
      strokeWidth={isSelected ? 0 : 0}
    />
  );
}
