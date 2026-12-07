import { Router } from 'express';
import * as reportsController from '../controllers/reports.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { blockDoctors } from '../middleware/blockDoctors.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, blockDoctors);

router.get('/daily', asyncHandler(reportsController.daily));
router.get('/month-to-date', asyncHandler(reportsController.monthToDate));
router.get('/monthly', asyncHandler(reportsController.monthly));

export default router;
