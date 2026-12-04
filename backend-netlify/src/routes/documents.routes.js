import { Router } from 'express';
import { upload } from '../middleware/upload.middleware.js';
import * as documentsController from '../controllers/documents.controller.js';

const router = Router();

router.get('/', documentsController.list);
router.post('/', upload.single('file'), documentsController.create);
router.get('/:id', documentsController.get);
router.get('/:id/file', documentsController.file);
router.put('/:id/metadata', documentsController.updateMetadata);
router.post('/:id/retry-ocr', documentsController.retryOcr);

export default router;
