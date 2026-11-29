import { useEffect, useRef } from 'react';
import { Transformer } from 'react-konva';
import Konva from 'konva';

interface Props {
  stageRef: React.RefObject<Konva.Stage | null>;
  selectedId: string | null;
}

/**
 * TransformerWrapper attaches Konva's built-in Transformer to whatever
 * shape matches selectedId. The shape components handle onTransformEnd
 * themselves (to normalise scale back to 1), so this component is purely
 * responsible for attaching/detaching the transformer node.
 */
export function TransformerWrapper({ stageRef, selectedId }: Props) {
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (!trRef.current || !stageRef.current) return;

    if (selectedId) {
      const node = stageRef.current.findOne(`#${selectedId}`);
      if (node) {
        trRef.current.nodes([node as Konva.Node]);
        trRef.current.getLayer()?.batchDraw();
      } else {
        trRef.current.nodes([]);
        trRef.current.getLayer()?.batchDraw();
      }
    } else {
      // Deselect: clear the transformer
      trRef.current.nodes([]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [selectedId, stageRef]);

  return (
    <Transformer
      ref={trRef}
      rotateEnabled
      keepRatio={false}
      enabledAnchors={[
        'top-left', 'top-center', 'top-right',
        'middle-left', 'middle-right',
        'bottom-left', 'bottom-center', 'bottom-right',
      ]}
      boundBoxFunc={(oldBox, newBox) =>
        // Prevent collapse to zero/negative size
        newBox.width < 5 || newBox.height < 5 ? oldBox : newBox
      }
    />
  );
}
