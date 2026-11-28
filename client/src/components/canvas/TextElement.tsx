import { useRef } from 'react';
import { Text } from 'react-konva';
import Konva from 'konva';
import type { CanvasElement } from '../../types/canvas';

interface Props {
  element: CanvasElement;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<CanvasElement>) => void;
}

export function TextElement({ element, isSelected, onSelect, onChange }: Props) {
  const shapeRef = useRef<Konva.Text>(null);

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
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        onChange({ x: e.target.x(), y: e.target.y() });
      }}
      /**
       * Text resize: scaleX affects the rendered width of the text box.
       * We store the new width and reset scale to 1.
       */
      onTransformEnd={() => {
        const node = shapeRef.current!;
        onChange({
          x:        node.x(),
          y:        node.y(),
          width:    Math.max(20, node.width() * node.scaleX()),
          rotation: node.rotation(),
        });
        node.scaleX(1);
        node.scaleY(1);
      }}
      // Visual selection indicator
      opacity={isSelected ? 1 : 1}
    />
  );
}
