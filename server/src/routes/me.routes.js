import { Router } from 'express';
import * as meDoctorController from '../controllers/meDoctor.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requirePatient } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requirePatient);

router.get('/doctor', asyncHandler(meDoctorController.getDoctor));
router.put('/doctor', asyncHandler(meDoctorController.linkDoctor));
router.delete('/doctor', asyncHandler(meDoctorController.unlinkDoctor));

export default router;
