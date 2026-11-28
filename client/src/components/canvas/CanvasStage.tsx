import { useEffect, useRef, useCallback } from 'react';
import { Stage, Layer } from 'react-konva';
import Konva from 'konva';
import { useCanvasStore } from '../../store/useCanvasStore';
import { RectElement } from './RectElement';
import { CircleElement } from './CircleElement';
import { TextElement } from './TextElement';
import { TransformerWrapper } from './TransformerWrapper';

export function CanvasStage() {
  const elements     = useCanvasStore((s) => s.elements);
  const selectedId   = useCanvasStore((s) => s.selectedId);
  const canvasWidth  = useCanvasStore((s) => s.canvasWidth);
  const canvasHeight = useCanvasStore((s) => s.canvasHeight);
  const setSelectedId = useCanvasStore((s) => s.setSelectedId);
  const updateElement = useCanvasStore((s) => s.updateElement);

  const stageRef = useRef<Konva.Stage>(null);

  // Delete key handler — works when stage has focus
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedId &&
        // Don't fire when typing in an input
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        useCanvasStore.getState().deleteElement(selectedId);
      }
    },
    [selectedId]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Click on empty stage background → deselect
  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (e.target === e.target.getStage()) {
      setSelectedId(null);
    }
  };

  return (
    <div style={{ background: '#fff', display: 'inline-block', boxShadow: '0 4px 24px rgba(0,0,0,0.3)' }}>
      <Stage
        ref={stageRef}
        width={canvasWidth}
        height={canvasHeight}
        onClick={handleStageClick}
        onTap={handleStageClick}
      >
        <Layer>
          {elements.map((el) => {
            const commonProps = {
              key: el.id,
              element: el,
              isSelected: el.id === selectedId,
              onSelect: () => setSelectedId(el.id),
              onChange: (patch: Parameters<typeof updateElement>[1]) =>
                updateElement(el.id, patch),
            };

            if (el.type === 'rect')   return <RectElement   {...commonProps} />;
            if (el.type === 'circle') return <CircleElement {...commonProps} />;
            if (el.type === 'text')   return <TextElement   {...commonProps} />;
            return null;
          })}
          <TransformerWrapper
            stageRef={stageRef}
            selectedId={selectedId}
          />
        </Layer>
      </Stage>
    </div>
  );
}
