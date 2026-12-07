import { Router } from 'express';
import { requireAdmin } from '../middleware/adminAuth.js';
import {
  getAdminStats,
  getAdminResources,
  updateAdminResource,
  deleteAdminResource,
  getAdminReports,
  updateAdminReport,
  resetDefaultSeeds,
  verifyAdminKey,
} from '../controllers/adminController.js';

const router = Router();

router.use(requireAdmin);

router.post('/verify', verifyAdminKey);
router.get('/verify', verifyAdminKey);

router.get('/stats', getAdminStats);

router.get('/resources', getAdminResources);
router.patch('/resources/:id', updateAdminResource);
router.delete('/resources/:id', deleteAdminResource);

router.get('/reports', getAdminReports);
router.patch('/reports/:id', updateAdminReport);

router.post('/reset-seeds', resetDefaultSeeds);

export default router;
