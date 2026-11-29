import type Konva from 'konva';

let stageInstance: Konva.Stage | null = null;

export function setStageInstance(stage: Konva.Stage | null) {
  stageInstance = stage;
}

export function getStageInstance(): Konva.Stage | null {
  return stageInstance;
}
