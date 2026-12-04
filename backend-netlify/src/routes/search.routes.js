import { Router } from 'express';
import * as searchController from '../controllers/search.controller.js';

const router = Router();

router.post('/', searchController.search);

export default router;
