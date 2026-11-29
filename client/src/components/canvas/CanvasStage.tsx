import { useEffect, useRef, useCallback, useState } from 'react';
import { Stage, Layer } from 'react-konva';
import Konva from 'konva';
import { useCanvasStore } from '../../store/useCanvasStore';
import { RectElement } from './RectElement';
import { CircleElement } from './CircleElement';
import { TextElement } from './TextElement';
import { TransformerWrapper } from './TransformerWrapper';
import { setStageInstance } from './stageRef';

export function CanvasStage() {
  const elements      = useCanvasStore((s) => s.elements);
  const selectedId    = useCanvasStore((s) => s.selectedId);
  const canvasWidth   = useCanvasStore((s) => s.canvasWidth);
  const canvasHeight  = useCanvasStore((s) => s.canvasHeight);
  const setSelectedId = useCanvasStore((s) => s.setSelectedId);
  const updateElement = useCanvasStore((s) => s.updateElement);
  const deleteElement = useCanvasStore((s) => s.deleteElement);
  const undo          = useCanvasStore((s) => s.undo);
  const redo          = useCanvasStore((s) => s.redo);
  const bringForward  = useCanvasStore((s) => s.bringForward);
  const sendBackward  = useCanvasStore((s) => s.sendBackward);
  const bringToFront  = useCanvasStore((s) => s.bringToFront);
  const sendToBack    = useCanvasStore((s) => s.sendToBack);

  const snapToGrid    = useCanvasStore((s) => s.snapToGrid);
  const gridSize      = useCanvasStore((s) => s.gridSize);
  const zoom          = useCanvasStore((s) => s.zoom);
  const pan           = useCanvasStore((s) => s.pan);
  const setZoom       = useCanvasStore((s) => s.setZoom);
  const setPan        = useCanvasStore((s) => s.setPan);

  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const stageRef = useRef<Konva.Stage>(null);

  // ── Global keyboard handler ───────────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const inInput =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement;

      if (e.code === 'Space' && !inInput) {
        e.preventDefault();
        if (!e.repeat) {
          setIsSpacePressed(true);
        }
      }

      if (inInput) return;

      // Delete / Backspace — remove selected element
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        deleteElement(selectedId);
        return;
      }

      // Ctrl+Z — undo
      if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }

      // Ctrl+Shift+Z — redo
      if (e.key === 'z' && (e.ctrlKey || e.metaKey) && e.shiftKey) {
        e.preventDefault();
        redo();
        return;
      }

      // Ctrl+Y — redo (Windows convention)
      if (e.key === 'y' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        redo();
        return;
      }

      // Layering shortcuts
      if (selectedId) {
        if (e.key === ']' && !e.shiftKey) {
          e.preventDefault();
          bringForward(selectedId);
        } else if (e.key === '[' && !e.shiftKey) {
          e.preventDefault();
          sendBackward(selectedId);
        } else if (e.key === '}' || (e.key === ']' && e.shiftKey)) {
          e.preventDefault();
          bringToFront(selectedId);
        } else if (e.key === '{' || (e.key === '[' && e.shiftKey)) {
          e.preventDefault();
          sendToBack(selectedId);
        }
      }
    },
    [selectedId, deleteElement, undo, redo, bringForward, sendBackward, bringToFront, sendToBack]
  );

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.code === 'Space') {
      setIsSpacePressed(false);
    }
  }, []);

  useEffect(() => {
    setStageInstance(stageRef.current);
    return () => {
      setStageInstance(null);
    };
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  // Click on empty stage background → deselect
  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (e.target === e.target.getStage()) {
      setSelectedId(null);
    }
  };

  // Zoom on mouse wheel
  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const scaleBy = 1.08;
    const stage = stageRef.current;
    if (!stage) return;

    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const direction = e.evt.deltaY < 0 ? 1 : -1;
    const newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const clampedScale = Math.min(3, Math.max(0.2, newScale));

    const newPos = {
      x: pointer.x - mousePointTo.x * clampedScale,
      y: pointer.y - mousePointTo.y * clampedScale,
    };

    setZoom(clampedScale);
    setPan(newPos);
  };

  return (
    <div
      style={{
        background: '#ffffff',
        backgroundImage: snapToGrid
          ? 'radial-gradient(circle, #cbd5e1 1.5px, transparent 1.5px)'
          : 'none',
        backgroundSize: `${gridSize * zoom}px ${gridSize * zoom}px`,
        backgroundPosition: `${pan.x}px ${pan.y}px`,
        display: 'inline-block',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        borderRadius: '6px',
        overflow: 'hidden',
        cursor: isSpacePressed ? 'grab' : 'default',
      }}
    >
      <Stage
        ref={(node) => {
          (stageRef as React.MutableRefObject<Konva.Stage | null>).current = node;
          setStageInstance(node);
        }}
        width={canvasWidth}
        height={canvasHeight}
        scaleX={zoom}
        scaleY={zoom}
        x={pan.x}
        y={pan.y}
        draggable={isSpacePressed}
        onDragEnd={(e) => {
          if (e.target === stageRef.current) {
            setPan({ x: e.target.x(), y: e.target.y() });
          }
        }}
        onWheel={handleWheel}
        onClick={handleStageClick}
        onTap={handleStageClick}
      >
        <Layer>
          {elements.map((el) => {
            const commonProps = {
              element: el,
              isSelected: el.id === selectedId,
              isDraggable: !isSpacePressed,
              onSelect: () => setSelectedId(el.id),
              onChange: (patch: Parameters<typeof updateElement>[1], forceSnapshot?: boolean) =>
                updateElement(el.id, patch, forceSnapshot),
            };

            if (el.type === 'rect')   return <RectElement   key={el.id} {...commonProps} />;
            if (el.type === 'circle') return <CircleElement key={el.id} {...commonProps} />;
            if (el.type === 'text')   return <TextElement   key={el.id} {...commonProps} />;
            return null;
          })}
          <TransformerWrapper stageRef={stageRef} selectedId={selectedId} />
        </Layer>
      </Stage>
    </div>
  );
}
