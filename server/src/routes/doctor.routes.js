import { Router } from 'express';
import * as doctorPortalController from '../controllers/doctorPortal.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireDoctor } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireDoctor);

router.get('/patients', asyncHandler(doctorPortalController.listPatients));
router.get('/patients/:patientId/reports/daily', asyncHandler(doctorPortalController.dailyReport));
router.get(
  '/patients/:patientId/reports/month-to-date',
  asyncHandler(doctorPortalController.monthToDateReport),
);
router.get(
  '/patients/:patientId/reports/monthly',
  asyncHandler(doctorPortalController.monthlyReport),
);

export default router;
