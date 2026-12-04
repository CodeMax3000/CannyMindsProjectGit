import { Router } from 'express';
import * as documentTypesController from '../controllers/documentTypes.controller.js';

const router = Router();

router.get('/', documentTypesController.list);
router.post('/', documentTypesController.create);
router.get('/:id', documentTypesController.get);
router.put('/:id', documentTypesController.update);
router.delete('/:id', documentTypesController.remove);
router.get('/:documentTypeId/fields', documentTypesController.listFields);
router.post('/:documentTypeId/fields', documentTypesController.createField);

export default router;
