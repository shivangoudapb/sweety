import { Router } from 'express';
import * as readingsController from '../controllers/readings.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { blockDoctors } from '../middleware/blockDoctors.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, blockDoctors);

router.post('/', asyncHandler(readingsController.create));
router.get('/', asyncHandler(readingsController.list));
router.put('/:id', asyncHandler(readingsController.update));
router.delete('/:id', asyncHandler(readingsController.remove));

export default router;
