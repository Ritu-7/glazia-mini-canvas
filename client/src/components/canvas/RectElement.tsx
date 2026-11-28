import { useRef } from 'react';
import { Rect } from 'react-konva';
import Konva from 'konva';
import type { CanvasElement } from '../../types/canvas';

interface Props {
  element: CanvasElement;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<CanvasElement>) => void;
}

export function RectElement({ element, isSelected, onSelect, onChange }: Props) {
  const shapeRef = useRef<Konva.Rect>(null);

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
      // After dragging: persist new x/y to store
      onDragEnd={(e) => {
        onChange({ x: e.target.x(), y: e.target.y() });
      }}
      /**
       * onTransformEnd: Konva Transformer modifies scaleX/scaleY on the node.
       * We must convert scale back to real width/height and reset scale to 1
       * so the stored data stays clean (no accumulated scale drift).
       */
      onTransformEnd={() => {
        const node = shapeRef.current!;
        onChange({
          x:        node.x(),
          y:        node.y(),
          width:    Math.max(5, node.width()  * node.scaleX()),
          height:   Math.max(5, node.height() * node.scaleY()),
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
