import { useRef } from 'react';
import { Text } from 'react-konva';
import Konva from 'konva';
import type { CanvasElement } from '../../types/canvas';
import { useCanvasStore } from '../../store/useCanvasStore';
import { snap } from '../../utils/snap';

interface Props {
  element: CanvasElement;
  isSelected: boolean;
  isDraggable?: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<CanvasElement>, forceSnapshot?: boolean) => void;
}

export function TextElement({ element, isSelected, isDraggable = true, onSelect, onChange }: Props) {
  const shapeRef = useRef<Konva.Text>(null);
  const snapToGrid = useCanvasStore((s) => s.snapToGrid);
  const gridSize   = useCanvasStore((s) => s.gridSize);

  return (
    <Text
      ref={shapeRef}
      id={element.id}
      x={element.x}
      y={element.y}
      text={element.text ?? 'Text'}
      fontSize={element.fontSize ?? 16}
      fill={element.fill}
      rotation={element.rotation}
      width={element.width}
      draggable={isDraggable}
      onClick={onSelect}
      onMouseDown={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        const x = snap(e.target.x(), gridSize, snapToGrid);
        const y = snap(e.target.y(), gridSize, snapToGrid);
        e.target.position({ x, y });
        onChange({ x, y }, true);
      }}
      /**
       * Text resize: scaleX affects width, scaleY scales fontSize.
       * We store the new width and fontSize, then reset scale to 1.
       */
      onTransformEnd={() => {
        const node = shapeRef.current!;
        const x = snap(node.x(), gridSize, snapToGrid);
        const y = snap(node.y(), gridSize, snapToGrid);
        node.position({ x, y });

        const rawW = node.width() * node.scaleX();
        const currentFontSize = element.fontSize ?? 16;
        const newFontSize = Math.max(8, Math.round(currentFontSize * node.scaleY()));
        const newWidth = Math.max(20, snap(rawW, gridSize, snapToGrid));

        onChange({
          x,
          y,
          width:    newWidth,
          fontSize: newFontSize,
          rotation: node.rotation(),
        }, true);
        node.scaleX(1);
        node.scaleY(1);
      }}
      // Visual selection indicator
      opacity={isSelected ? 1 : 1}
    />
  );
}
