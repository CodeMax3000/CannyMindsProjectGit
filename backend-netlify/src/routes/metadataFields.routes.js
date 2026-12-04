import { Router } from 'express';
import * as metadataFieldsController from '../controllers/metadataFields.controller.js';

const router = Router();

router.put('/:id', metadataFieldsController.update);
router.delete('/:id', metadataFieldsController.remove);

export default router;
