import { Router } from 'express';
import { validate } from '../middleware/validate';
import {
  createCanvasSchema,
  updateCanvasSchema,
  idParamSchema,
} from '../schemas/canvas.schema';
import {
  createCanvas,
  listCanvases,
  getCanvas,
  updateCanvas,
  deleteCanvas,
} from '../controllers/canvas.controller';

const router = Router();

router.post('/',   validate(createCanvasSchema), createCanvas);
router.get('/',    listCanvases);
router.get('/:id', validate(idParamSchema, 'params'), getCanvas);
router.put('/:id', validate(idParamSchema, 'params'), validate(updateCanvasSchema), updateCanvas);
router.delete('/:id', validate(idParamSchema, 'params'), deleteCanvas);

export default router;
