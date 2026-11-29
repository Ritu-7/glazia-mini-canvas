import { useRef } from 'react';
import { Circle } from 'react-konva';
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

export function CircleElement({ element, isSelected, onSelect, onChange }: Props) {
  const shapeRef = useRef<Konva.Circle>(null);
  const snapToGrid = useCanvasStore((s) => s.snapToGrid);
  const gridSize   = useCanvasStore((s) => s.gridSize);

  return (
    <Circle
      ref={shapeRef}
      id={element.id}
      x={element.x}
      y={element.y}
      radius={element.radius ?? 50}
      fill={element.fill}
      rotation={element.rotation}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        onChange({
          x: snap(e.target.x(), gridSize, snapToGrid),
          y: snap(e.target.y(), gridSize, snapToGrid),
        });
      }}
      /**
       * For circles, Konva scales uniformly via scaleX.
       * New radius = original radius * scaleX (we average X and Y for safety).
       */
      onTransformEnd={() => {
        const node = shapeRef.current!;
        const scaleAvg = (node.scaleX() + node.scaleY()) / 2;
        const rawRadius = node.radius() * scaleAvg;
        onChange({
          x:        snap(node.x(), gridSize, snapToGrid),
          y:        snap(node.y(), gridSize, snapToGrid),
          radius:   Math.max(5, snap(rawRadius, gridSize, snapToGrid)),
          rotation: node.rotation(),
        });
        node.scaleX(1);
        node.scaleY(1);
      }}
      strokeWidth={isSelected ? 0 : 0}
    />
  );
}
