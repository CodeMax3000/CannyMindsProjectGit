import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../config/db.js';
import documentTypesRoutes from './documentTypes.routes.js';
import metadataFieldsRoutes from './metadataFields.routes.js';
import documentsRoutes from './documents.routes.js';
import searchRoutes from './search.routes.js';

const router = Router();

router.get('/health', asyncHandler(async (req, res) => {
  await query('SELECT 1');
  res.json({ data: { ok: true } });
}));

router.use('/document-types', documentTypesRoutes);
router.use('/metadata-fields', metadataFieldsRoutes);
router.use('/documents', documentsRoutes);
router.use('/search', searchRoutes);

export default router;
